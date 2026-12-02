/**
 * Suggerimento semantico (AI cloud): controlli prima e dopo il provider, fallback silenzioso.
 * Nessuna chiamata di rete reale: `fetch` è sempre sostituito da uno stub.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, POST, resetRateLimit } from '../api/semantic';
import {
  SEMANTIC_CATALOG,
  buildSemanticPrompt,
  semanticJsonSchema,
  validateSuggestions,
} from '../src/agents/semantic';

const HOST = 'salutecomune.example';
const ENABLED = { AI_ENABLED: 'true', OPENAI_API_KEY: 'sk-test-non-reale', AI_MODEL: 'modello-di-prova' };

function post(body: unknown, headers: Record<string, string> = {}, raw?: string): Request {
  return new Request(`https://${HOST}/api/semantic`, {
    method: 'POST',
    headers: {
      host: HOST,
      origin: `https://${HOST}`,
      'sec-fetch-site': 'same-origin',
      'content-type': 'application/json',
      'x-forwarded-for': '203.0.113.7',
      ...headers,
    },
    body: raw ?? JSON.stringify(body),
  });
}

function openAiReply(interests: { id: string; evidence: string }[]): Response {
  return new Response(
    JSON.stringify({
      status: 'completed',
      output: [
        { type: 'reasoning', content: [] },
        { type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ interests }) }] },
      ],
    }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  );
}

const BIKE = {
  title: 'Ripariamo le biciclette insieme',
  description: 'Un laboratorio per recuperare vecchie biciclette con gli attrezzi giusti e fare due chiacchiere in compagnia.',
};

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  resetRateLimit();
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'info').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('Validazione delle uscite del modello', () => {
  const text = 'Leggiamo poesie al parco e camminiamo un po’';

  it('tiene solo ID del catalogo, con citazione presente nel testo', () => {
    const out = validateSuggestions(
      {
        interests: [
          { id: 'poesia', evidence: 'poesie' },
          { id: 'inventato', evidence: 'parco' },
          { id: 'movimento', evidence: 'corsa in montagna' },
          { id: 'lettura', evidence: 'Leggiamo' },
          { id: 'poesia', evidence: 'poesie' },
        ],
      },
      text,
    );
    expect(out).toEqual([
      { id: 'poesia', evidence: 'poesie' },
      { id: 'lettura', evidence: 'Leggiamo' },
    ]);
  });

  it('normalizza il testo (caratteri invisibili, maiuscole) e scarta citazioni bloccate da Guardian', () => {
    expect(validateSuggestions([{ id: 'poesia', evidence: 'POE​SIE' }], text)).toEqual([{ id: 'poesia', evidence: 'POESIE' }]);
    expect(validateSuggestions([{ id: 'cucina', evidence: 'ricetta del farmacista' }], 'una ricetta del farmacista')).toEqual([]);
  });

  it('al massimo 5 suggerimenti, e nessuno se l’uscita non rispetta lo schema', () => {
    const many = SEMANTIC_CATALOG.map((i) => ({ id: i.id, evidence: 'insieme' }));
    expect(validateSuggestions({ interests: many }, 'facciamolo insieme')).toHaveLength(5);
    expect(validateSuggestions({ interests: 'poesia' }, text)).toEqual([]);
    expect(validateSuggestions(null, text)).toEqual([]);
  });

  it('il prompt contiene solo testo della proposta e catalogo; lo schema vincola gli ID', () => {
    const prompt = buildSemanticPrompt(BIKE.title, BIKE.description);
    expect(prompt.input).toBe(`Titolo: ${BIKE.title}\nDescrizione: ${BIKE.description}`);
    for (const i of SEMANTIC_CATALOG) expect(prompt.instructions).toContain(`- ${i.id}: ${i.label}`);
    expect(prompt.instructions).toMatch(/Non dedurre mai salute, età, emozioni/);
    const schema = JSON.stringify(semanticJsonSchema());
    expect(schema).toContain(JSON.stringify(SEMANTIC_CATALOG.map((i) => i.id)));
  });
});

describe('GET /api/semantic', () => {
  it('AI disattivata o configurazione incompleta: available false, nessun segreto', async () => {
    vi.stubEnv('AI_ENABLED', 'false');
    vi.stubEnv('OPENAI_API_KEY', ENABLED.OPENAI_API_KEY);
    vi.stubEnv('AI_MODEL', ENABLED.AI_MODEL);
    expect(await GET().json()).toEqual({ available: false });
    vi.stubEnv('AI_ENABLED', 'true');
    vi.stubEnv('OPENAI_API_KEY', '');
    expect(await GET().json()).toEqual({ available: false });
  });

  it('AI attiva: provider e modello, mai la chiave; risposta non in cache', async () => {
    for (const [k, v] of Object.entries(ENABLED)) vi.stubEnv(k, v);
    const res = GET();
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ available: true, provider: 'openai', model: ENABLED.AI_MODEL });
    expect(text).not.toContain(ENABLED.OPENAI_API_KEY);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});

describe('POST /api/semantic', () => {
  beforeEach(() => {
    for (const [k, v] of Object.entries(ENABLED)) vi.stubEnv(k, v);
  });

  it('input troppo grande o fuori schema: rifiutato senza chiamare il provider', async () => {
    const big = await POST(post(null, {}, JSON.stringify({ title: 'x', description: 'a'.repeat(3000) })));
    expect(big.status).toBe(413);
    expect(await big.json()).toEqual({ status: 'non-disponibile', interests: [] });
    expect((await POST(post({ title: 'a'.repeat(81), description: 'ok' }))).status).toBe(400);
    expect((await POST(post({ title: 'Titolo', description: 'b'.repeat(501) }))).status).toBe(400);
    expect((await POST(post({ ...BIKE, persona: { age: 76 } }))).status).toBe(400);
    expect((await POST(post(null, {}, '{non json'))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('origine diversa: rifiutata', async () => {
    expect((await POST(post(BIKE, { 'sec-fetch-site': 'cross-site' }))).status).toBe(403);
    expect((await POST(post(BIKE, { origin: 'https://altro.example' }))).status).toBe(403);
    // Senza Origin (per esempio uno script con curl): rifiutata.
    const noOrigin = post(BIKE);
    noOrigin.headers.delete('origin');
    expect((await POST(noOrigin)).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('testo bloccato da Guardian: "rifiutato" e fetch mai chiamato', async () => {
    const res = await POST(post({ title: 'Gruppo farmaci', description: 'Parliamo di dosaggi e pastiglie' }));
    expect(await res.json()).toEqual({ status: 'rifiutato', interests: [] });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('AI disattivata: "non-disponibile" senza chiamare il provider', async () => {
    vi.stubEnv('AI_ENABLED', '');
    expect(await (await POST(post(BIKE))).json()).toEqual({ status: 'non-disponibile', interests: [] });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('errore del provider: "non-disponibile", nessun dettaglio esposto', async () => {
    fetchMock.mockResolvedValue(new Response('{"error":{"message":"segreto interno"}}', { status: 500 }));
    const res = await POST(post(BIKE));
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ status: 'non-disponibile', interests: [] });
    expect(text).not.toContain('segreto');
    fetchMock.mockRejectedValue(new TypeError('network down'));
    expect(await (await POST(post(BIKE))).json()).toEqual({ status: 'non-disponibile', interests: [] });
  });

  it('timeout di 8 s: "non-disponibile"', async () => {
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => init.signal?.addEventListener('abort', () => reject(new Error('aborted')))),
    );
    vi.useFakeTimers();
    const pending = POST(post(BIKE));
    await vi.advanceTimersByTimeAsync(8001);
    expect(await (await pending).json()).toEqual({ status: 'non-disponibile', interests: [] });
  });

  it('risposta valida del provider: solo elementi validati; richiesta senza dati personali', async () => {
    fetchMock.mockResolvedValue(
      openAiReply([
        { id: 'riparazione', evidence: 'Ripariamo' },
        { id: 'ciclismo', evidence: 'biciclette' },
        { id: 'manualita', evidence: 'attrezzi' },
        { id: 'id-inventato', evidence: 'laboratorio' },
        { id: 'cultura', evidence: 'storia del quartiere' },
        { id: 'tecnologia', evidence: 'chiacchiere' },
      ]),
    );
    const res = await POST(post(BIKE));
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({
      status: 'ok',
      interests: [
        { id: 'riparazione', evidence: 'Ripariamo' },
        { id: 'ciclismo', evidence: 'biciclette' },
        { id: 'manualita', evidence: 'attrezzi' },
        { id: 'tecnologia', evidence: 'chiacchiere' },
      ],
      provider: 'openai',
      model: ENABLED.AI_MODEL,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.openai.com/v1/responses');
    const sent = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(sent).toMatchObject({ model: ENABLED.AI_MODEL, store: false, text: { format: { type: 'json_schema', strict: true } } });
    expect(Object.keys(sent).sort()).toEqual(['input', 'instructions', 'max_output_tokens', 'model', 'store', 'text']);
    expect(String(init.body)).not.toMatch(/anna|giovanni|età:|"age"/i);
  });

  it('rate limit per IP (per istanza): oltre 10 richieste al minuto', async () => {
    vi.stubEnv('AI_ENABLED', 'false');
    for (let i = 0; i < 10; i++) expect((await POST(post(BIKE))).status).toBe(200);
    expect((await POST(post(BIKE))).status).toBe(429);
    expect((await POST(post(BIKE, { 'x-forwarded-for': '198.51.100.1' }))).status).toBe(200);
  });

  it('tetto complessivo per istanza: al massimo 30 chiamate al fornitore al minuto, contate solo quelle vere', async () => {
    fetchMock.mockImplementation(async () => openAiReply([{ id: 'ciclismo', evidence: 'biciclette' }]));
    // Richieste rifiutate prima del fornitore (Guardian) non consumano il tetto.
    for (let i = 0; i < 40; i++) {
      const r = await POST(post({ title: 'Gruppo farmaci', description: 'Parliamo di dosaggi' }, { 'x-forwarded-for': `192.0.2.${i}` }));
      expect(r.status).toBe(200);
    }
    for (let i = 0; i < 30; i++) expect((await POST(post(BIKE, { 'x-forwarded-for': `198.51.100.${i}` }))).status).toBe(200);
    expect((await POST(post(BIKE, { 'x-forwarded-for': '203.0.113.250' }))).status).toBe(429);
    expect(fetchMock).toHaveBeenCalledTimes(30);
  });
});

describe('Client src/services/semantic.ts', () => {
  it('qualsiasi errore diventa "non-disponibile" o available false; lo stato resta in memoria', async () => {
    vi.resetModules();
    const client = await import('../src/services/semantic');
    fetchMock.mockResolvedValue(new Response('<!doctype html>', { status: 200, headers: { 'content-type': 'text/html' } }));
    expect(await client.fetchSemanticStatus()).toEqual({ available: false });
    expect(await client.fetchSemanticStatus()).toEqual({ available: false });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/semantic');

    fetchMock.mockResolvedValue(new Response('Not found', { status: 404 }));
    expect(await client.suggestInterests(BIKE.title, BIKE.description)).toEqual({ status: 'non-disponibile', interests: [] });
    fetchMock.mockRejectedValue(new TypeError('offline'));
    expect(await client.suggestInterests(BIKE.title, BIKE.description)).toEqual({ status: 'non-disponibile', interests: [] });
  });

  it('ricontrolla le citazioni anche lato client', async () => {
    vi.resetModules();
    const client = await import('../src/services/semantic');
    fetchMock.mockResolvedValue(
      Response.json({
        status: 'ok',
        interests: [
          { id: 'ciclismo', evidence: 'biciclette' },
          { id: 'orto', evidence: 'pomodori' },
        ],
        provider: 'openai',
        model: 'm',
      }),
    );
    const r = await client.suggestInterests(BIKE.title, BIKE.description);
    expect(r).toEqual({ status: 'ok', interests: [{ id: 'ciclismo', evidence: 'biciclette' }], provider: 'openai', model: 'm' });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({ title: BIKE.title, description: BIKE.description });
  });
});

describe('Provider OpenRouter (AI_PROVIDER=openrouter)', () => {
  const OR = { AI_ENABLED: 'true', AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: 'sk-or-test-non-reale', AI_MODEL: 'fornitore/modello-di-prova' };

  function orReply(interests: { id: string; evidence: string }[], extra: Record<string, unknown> = {}): Response {
    return new Response(
      JSON.stringify({ choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: JSON.stringify({ interests }), ...extra } }] }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
  }

  beforeEach(() => {
    for (const [k, v] of Object.entries(OR)) vi.stubEnv(k, v);
    vi.stubEnv('OPENAI_API_KEY', '');
  });

  it('configurazione: serve la chiave di OpenRouter; la chiave di OpenAI non basta; provider sconosciuto = spento', async () => {
    expect(await GET().json()).toEqual({ available: true, provider: 'openrouter', model: OR.AI_MODEL });
    vi.stubEnv('OPENROUTER_API_KEY', '');
    vi.stubEnv('OPENAI_API_KEY', 'sk-test-non-reale');
    expect(await GET().json()).toEqual({ available: false });
    vi.stubEnv('OPENROUTER_API_KEY', OR.OPENROUTER_API_KEY);
    vi.stubEnv('AI_PROVIDER', 'altro');
    expect(await GET().json()).toEqual({ available: false });
    vi.stubEnv('AI_PROVIDER', 'openrouter');
    vi.stubEnv('AI_MODEL', '');
    expect(await GET().json()).toEqual({ available: false });
  });

  it('GET non espone la chiave', async () => {
    expect(await GET().text()).not.toContain(OR.OPENROUTER_API_KEY);
  });

  it('richiesta: schema rigido, nessuna conservazione dei dati, nessun dato personale; risposta validata', async () => {
    fetchMock.mockResolvedValue(
      orReply([
        { id: 'riparazione', evidence: 'Ripariamo' },
        { id: 'id-inventato', evidence: 'laboratorio' },
        { id: 'ciclismo', evidence: 'parola che nel testo non c’è' },
      ]),
    );
    const res = await POST(post(BIKE));
    expect(await res.json()).toEqual({
      status: 'ok',
      interests: [{ id: 'riparazione', evidence: 'Ripariamo' }],
      provider: 'openrouter',
      model: OR.AI_MODEL,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${OR.OPENROUTER_API_KEY}`);
    const sent = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(sent).toMatchObject({
      model: OR.AI_MODEL,
      response_format: { type: 'json_schema', json_schema: { strict: true } },
      provider: { require_parameters: true, data_collection: 'deny' },
    });
    expect(Object.keys(sent).sort()).toEqual(['max_tokens', 'messages', 'model', 'provider', 'response_format']);
    expect((sent.messages as { role: string }[]).map((m) => m.role)).toEqual(['system', 'user']);
    expect(String(init.body)).not.toMatch(/anna|giovanni|età:|"age"|sk-or-test/i);
  });

  it('errori del provider: "non-disponibile", nessun dettaglio esposto', async () => {
    const bad: Response[] = [
      new Response('{}', { status: 402 }),
      new Response(JSON.stringify({ error: { message: 'dettaglio interno' } }), { status: 200 }),
      new Response(JSON.stringify({ choices: [] }), { status: 200 }),
      orReply([{ id: 'ciclismo', evidence: 'biciclette' }], { refusal: 'no' }),
      new Response(JSON.stringify({ choices: [{ finish_reason: 'length', message: { content: '{"interests":[' } }] }), { status: 200 }),
      new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: 'non è json' } }] }), { status: 200 }),
    ];
    for (const reply of bad) {
      resetRateLimit();
      fetchMock.mockResolvedValueOnce(reply);
      const res = await POST(post(BIKE));
      expect(await res.text()).toBe(JSON.stringify({ status: 'non-disponibile', interests: [] }));
    }
  });
});
