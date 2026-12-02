/**
 * Vercel Function (runtime Node.js, handler Web standard con export GET/POST).
 * Suggerimento semantico degli interessi di una proposta tramite un provider AI cloud, con controlli prima e dopo.
 *
 * Variabili d'ambiente (solo server, mai con prefisso VITE_):
 * - AI_ENABLED=true      interruttore esplicito; qualsiasi altro valore disattiva l'AI
 * - OPENAI_API_KEY       chiave del provider (mai restituita né registrata)
 * - AI_MODEL             nome del modello (restituito al client per trasparenza)
 *
 * Limiti: corpo JSON ≤ 2 KB, titolo ≤ 80, descrizione ≤ 500, solo stessa origine, timeout 8 s,
 * rate limit indicativo per IP IN MEMORIA: vale per singola istanza della funzione, non è globale.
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
const RATE_LIMIT = { max: 10, windowMs: 60_000, maxTrackedIps: 5000 };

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
  const apiKey = env.OPENAI_API_KEY?.trim();
  const model = env.AI_MODEL?.trim();
  if (env.AI_ENABLED !== 'true' || !apiKey || !model) return { available: false };
  return { available: true, provider: createOpenAIProvider(apiKey, model) };
}

// --- Controlli sulla richiesta ------------------------------------------------------------------

const hits = new Map<string, number[]>();

export function resetRateLimit(): void {
  hits.clear();
}

function clientIp(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'sconosciuto';
}

function rateLimited(ip: string, now = Date.now()): boolean {
  if (hits.size > RATE_LIMIT.maxTrackedIps) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT.windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > RATE_LIMIT.max;
}

/** Solo stessa origine: Sec-Fetch-Site, se presente, deve essere same-origin; Origin, se presente, deve avere lo stesso host. */
function sameOrigin(req: Request): boolean {
  const site = req.headers.get('sec-fetch-site');
  if (site !== null && site !== 'same-origin') return false;
  const origin = req.headers.get('origin');
  if (!origin) return true;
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
