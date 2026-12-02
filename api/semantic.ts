/**
 * Vercel Function (runtime Node.js, handler Web standard con export GET/POST).
 * Suggerimento semantico degli interessi di una proposta tramite un provider AI cloud, con controlli prima e dopo.
 *
 * Variabili d'ambiente (solo server, mai con prefisso VITE_):
 * - AI_ENABLED=true      interruttore esplicito; qualsiasi altro valore disattiva l'AI
 * - AI_PROVIDER          'openai' (predefinito) oppure 'openrouter'; qualsiasi altro valore disattiva l'AI
 * - OPENAI_API_KEY       chiave di OpenAI (se AI_PROVIDER è openai)
 * - OPENROUTER_API_KEY   chiave di OpenRouter (se AI_PROVIDER è openrouter). Le chiavi non vengono mai restituite né registrate
 * - AI_MODEL             nome del modello (restituito al client per trasparenza); con OpenRouter nella forma fornitore/modello
 *
 * Limiti: corpo JSON ≤ 2 KB, titolo ≤ 80, descrizione ≤ 500, solo stessa origine, timeout 8 s,
 * rate limit indicativo IN MEMORIA: 10 richieste al minuto per IP e 30 chiamate al fornitore al minuto in totale
 * (contate solo le richieste valide che lo raggiungerebbero davvero). Vale per singola istanza della funzione,
 * non è globale. Il vero tetto di spesa va impostato nell'account del fornitore AI.
 * Nei log finiscono solo codici di stato, mai i testi. Nessuna risposta grezza del provider esce da qui.
 */
import {
  NOT_AVAILABLE,
  ProviderOutputSchema,
  SEMANTIC_LIMITS,
  SemanticRequestSchema,
  buildSemanticPrompt,
  screenSemanticInput,
  semanticJsonSchema,
  validateSuggestions,
  type SemanticPrompt,
  type SemanticResult,
  type SemanticStatus,
} from '../src/agents/semantic.js';

const PROVIDER_TIMEOUT_MS = 8000;
const RATE_LIMIT = { max: 10, globalMax: 30, windowMs: 60_000, maxTrackedIps: 5000 };

// --- Provider -----------------------------------------------------------------------------------

/** Interfaccia indipendente dal provider: restituisce l'output strutturato grezzo, da validare a valle. */
export interface SemanticProvider {
  readonly name: string;
  readonly model: string;
  suggest(prompt: SemanticPrompt, signal: AbortSignal): Promise<unknown>;
}

export class ProviderError extends Error {
  readonly code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

/** OpenAI Responses API con output strutturato (text.format json_schema, strict). Solo fetch, nessun SDK. */
export function createOpenAIProvider(apiKey: string, model: string): SemanticProvider {
  return {
    name: 'openai',
    model,
    async suggest(prompt, signal) {
      const res = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          instructions: prompt.instructions,
          input: prompt.input,
          text: { format: { type: 'json_schema', name: 'interessi_proposta', schema: semanticJsonSchema(), strict: true } },
          max_output_tokens: 2000,
          store: false,
        }),
        signal,
      });
      if (!res.ok) throw new ProviderError(`HTTP_${res.status}`);
      const data = (await res.json()) as {
        status?: string;
        output?: { type?: string; content?: { type?: string; text?: string }[] }[];
      };
      if (data.status && data.status !== 'completed') throw new ProviderError(`STATUS_${data.status.toUpperCase()}`);
      const parts = (data.output ?? []).filter((o) => o.type === 'message').flatMap((o) => o.content ?? []);
      if (parts.some((p) => p.type === 'refusal')) throw new ProviderError('REFUSAL');
      const text = parts.find((p) => p.type === 'output_text')?.text;
      if (typeof text !== 'string') throw new ProviderError('NO_OUTPUT');
      return JSON.parse(text) as unknown;
    },
  };
}

/**
 * OpenRouter (API compatibile con le chat completions) con output strutturato (response_format json_schema, strict).
 * `require_parameters` esclude i fornitori che ignorerebbero lo schema; `data_collection: 'deny'` esclude quelli che
 * conservano o usano le richieste per l'addestramento. Solo fetch, nessun SDK.
 */
export function createOpenRouterProvider(apiKey: string, model: string): SemanticProvider {
  return {
    name: 'openrouter',
    model,
    async suggest(prompt, signal) {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: prompt.instructions },
            { role: 'user', content: prompt.input },
          ],
          response_format: { type: 'json_schema', json_schema: { name: 'interessi_proposta', strict: true, schema: semanticJsonSchema() } },
          max_tokens: 2000,
          provider: { require_parameters: true, data_collection: 'deny' },
        }),
        signal,
      });
      if (!res.ok) throw new ProviderError(`HTTP_${res.status}`);
      const data = (await res.json()) as {
        error?: unknown;
        choices?: { finish_reason?: string | null; message?: { content?: unknown; refusal?: unknown } }[];
      };
      if (data.error) throw new ProviderError('PROVIDER_ERROR');
      const choice = data.choices?.[0];
      if (!choice) throw new ProviderError('NO_OUTPUT');
      if (choice.message?.refusal) throw new ProviderError('REFUSAL');
      if (choice.finish_reason && choice.finish_reason !== 'stop') throw new ProviderError(`STATUS_${String(choice.finish_reason).toUpperCase()}`);
      const text = choice.message?.content;
      if (typeof text !== 'string') throw new ProviderError('NO_OUTPUT');
      return JSON.parse(text) as unknown;
    },
  };
}

// --- Configurazione -----------------------------------------------------------------------------

type Env = Record<string, string | undefined>;

function processEnv(): Env {
  return (globalThis as { process?: { env?: Env } }).process?.env ?? {};
}

export interface SemanticConfig {
  available: boolean;
  provider?: SemanticProvider;
}

export function readSemanticConfig(env: Env = processEnv()): SemanticConfig {
  const name = env.AI_PROVIDER?.trim() || 'openai';
  const model = env.AI_MODEL?.trim();
  if (env.AI_ENABLED !== 'true' || !model) return { available: false };
  if (name === 'openai') {
    const apiKey = env.OPENAI_API_KEY?.trim();
    return apiKey ? { available: true, provider: createOpenAIProvider(apiKey, model) } : { available: false };
  }
  if (name === 'openrouter') {
    const apiKey = env.OPENROUTER_API_KEY?.trim();
    return apiKey ? { available: true, provider: createOpenRouterProvider(apiKey, model) } : { available: false };
  }
  return { available: false };
}

// --- Controlli sulla richiesta ------------------------------------------------------------------

const hits = new Map<string, number[]>();
let globalHits: number[] = [];

export function resetRateLimit(): void {
  hits.clear();
  globalHits = [];
}

/** Su Vercel x-forwarded-for e x-real-ip sono impostati dalla piattaforma con l'IP del client. */
function clientIp(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'sconosciuto';
}

/** Limite per IP, controllato per primo su ogni richiesta. */
function rateLimited(ip: string, now = Date.now()): boolean {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT.windowMs);
  recent.push(now);
  // Reinserisce l'IP in fondo: la Map resta ordinata dal meno recente, che viene tolto per primo.
  hits.delete(ip);
  hits.set(ip, recent);
  while (hits.size > RATE_LIMIT.maxTrackedIps) {
    const oldest = hits.keys().next().value;
    if (oldest === undefined) break;
    hits.delete(oldest);
  }
  return recent.length > RATE_LIMIT.max;
}

/**
 * Tetto complessivo per istanza sulle chiamate al fornitore: si consuma solo subito prima di una chiamata vera,
 * dopo schema, Guardian e configurazione. Se si esaurisce, l'AI risponde "non disponibile" e restano le regole:
 * l'app continua a funzionare. Il controllo vero della spesa è il budget nell'account del fornitore.
 */
function globalBudgetExhausted(now = Date.now()): boolean {
  globalHits = globalHits.filter((t) => now - t < RATE_LIMIT.windowMs);
  if (globalHits.length >= RATE_LIMIT.globalMax) return true;
  globalHits.push(now);
  return false;
}

/**
 * Solo stessa origine. I browser inviano sempre Origin nelle POST fatte con fetch: una richiesta senza Origin
 * non viene dal sito e si rifiuta. Sec-Fetch-Site, se presente, deve essere same-origin.
 * È un filtro contro l'uso dal browser di altri siti, non un'autenticazione: uno script può falsificare le intestazioni.
 */
function sameOrigin(req: Request): boolean {
  const site = req.headers.get('sec-fetch-site');
  if (site !== null && site !== 'same-origin') return false;
  const origin = req.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host === (req.headers.get('host') ?? new URL(req.url).host);
  } catch {
    return false;
  }
}

/** Legge al massimo `max` byte: oltre, restituisce null senza leggere il resto. */
async function readLimited(req: Request, max: number): Promise<string | null> {
  const declared = Number(req.headers.get('content-length') ?? '0');
  if (declared > max) return null;
  if (!req.body) return '';
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    all.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder().decode(all);
}

function json(body: SemanticResult | SemanticStatus, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

function logStatus(code: string): void {
  // Solo codici: mai titolo, descrizione, citazioni o risposta del provider.
  console.info(`[semantic] ${code}`);
}

// --- Handler ------------------------------------------------------------------------------------

export function GET(): Response {
  const config = readSemanticConfig();
  return json(config.available && config.provider ? { available: true, provider: config.provider.name, model: config.provider.model } : { available: false });
}

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) {
    logStatus('403_ORIGIN');
    return json(NOT_AVAILABLE, 403);
  }
  if (rateLimited(clientIp(req))) {
    logStatus('429_RATE_LIMIT');
    return json(NOT_AVAILABLE, 429);
  }
  const raw = await readLimited(req, SEMANTIC_LIMITS.maxBodyBytes);
  if (raw === null) {
    logStatus('413_TOO_LARGE');
    return json(NOT_AVAILABLE, 413);
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    logStatus('400_JSON');
    return json(NOT_AVAILABLE, 400);
  }
  const parsed = SemanticRequestSchema.safeParse(body);
  if (!parsed.success) {
    logStatus('400_SCHEMA');
    return json(NOT_AVAILABLE, 400);
  }
  const { title, description } = parsed.data;

  // Guardian prima di qualunque chiamata esterna.
  if (!screenSemanticInput(title, description).allowed) {
    logStatus('200_RIFIUTATO');
    return json({ status: 'rifiutato', interests: [] });
  }

  const config = readSemanticConfig();
  if (!config.available || !config.provider) {
    logStatus('200_DISABLED');
    return json(NOT_AVAILABLE);
  }
  const provider = config.provider;
  if (globalBudgetExhausted()) {
    logStatus('429_GLOBAL_BUDGET');
    return json(NOT_AVAILABLE, 429);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  try {
    const output = await provider.suggest(buildSemanticPrompt(title, description), controller.signal);
    const checked = ProviderOutputSchema.safeParse(output);
    if (!checked.success) {
      logStatus('200_PROVIDER_SCHEMA_INVALID');
      return json(NOT_AVAILABLE);
    }
    const interests = validateSuggestions(checked.data.interests, `${title}\n${description}`);
    logStatus(`200_OK_${interests.length}`);
    return json({ status: 'ok', interests, provider: provider.name, model: provider.model });
  } catch (error) {
    const code = controller.signal.aborted ? 'TIMEOUT' : error instanceof ProviderError ? error.code : 'ERROR';
    logStatus(`200_PROVIDER_${code}`);
    return json(NOT_AVAILABLE);
  } finally {
    clearTimeout(timer);
  }
}
