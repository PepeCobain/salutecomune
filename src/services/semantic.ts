/**
 * Client del suggerimento semantico (AI cloud). È l'UNICO modulo di src/ che fa chiamate di rete,
 * e solo verso il percorso relativo /api/semantic (Vercel Function dello stesso sito).
 * Qualsiasi errore, 404 (in locale con `vite` le funzioni non esistono), timeout o AI disattivata
 * diventa "non disponibile": il percorso a regole non dipende mai da qui.
 */
import {
  NOT_AVAILABLE,
  SEMANTIC_ENDPOINT,
  SemanticResultSchema,
  SemanticStatusSchema,
  validateSuggestions,
  type SemanticResult,
  type SemanticStatus,
} from '../agents/semantic';

const STATUS_TIMEOUT_MS = 3000;
const SUGGEST_TIMEOUT_MS = 9000;

async function call(init: RequestInit, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(SEMANTIC_ENDPOINT, {
      ...init,
      headers: { Accept: 'application/json', ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('application/json')) throw new Error(`HTTP_${res.status}`);
    return (await res.json()) as unknown;
  } finally {
    clearTimeout(timer);
  }
}

let statusPromise: Promise<SemanticStatus> | null = null;

/** Stato dell'AI cloud (GET), memorizzato per il caricamento della pagina. Qualsiasi errore: non disponibile. */
export function fetchSemanticStatus(): Promise<SemanticStatus> {
  statusPromise ??= call({ method: 'GET' }, STATUS_TIMEOUT_MS)
    .then((data): SemanticStatus => {
      const parsed = SemanticStatusSchema.safeParse(data);
      if (!parsed.success || !parsed.data.available) return { available: false };
      return parsed.data;
    })
    .catch((): SemanticStatus => ({ available: false }));
  return statusPromise;
}

/** Suggerimenti AI per titolo e descrizione (POST). Ricontrolla l'esito anche lato client. */
export async function suggestInterests(title: string, description: string): Promise<SemanticResult> {
  try {
    const data = await call({ method: 'POST', body: JSON.stringify({ title, description }) }, SUGGEST_TIMEOUT_MS);
    const parsed = SemanticResultSchema.safeParse(data);
    if (!parsed.success) return NOT_AVAILABLE;
    if (parsed.data.status !== 'ok') return { status: parsed.data.status, interests: [] };
    return { ...parsed.data, interests: validateSuggestions(parsed.data.interests, `${title}\n${description}`) };
  } catch {
    return NOT_AVAILABLE;
  }
}
