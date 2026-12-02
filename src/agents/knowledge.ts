import { APPROVED_CONTENT, SOURCES } from '../data/demo';
import type { ApprovedContent, SourceRecord } from '../types/contracts';

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Una parola chiave corta (fino a 4 lettere, es. "cie", "fse", "112") vale solo come parola intera;
 * una più lunga deve trovarsi all'inizio di una parola ("sport" sì in "sportivo", no in "trasporto").
 */
function keywordMatches(query: string, keyword: string): boolean {
  const k = escapeRegExp(normalize(keyword));
  const end = keyword.length <= 4 ? '(?![a-z0-9])' : '';
  return new RegExp(`(?<![a-z0-9])${k}${end}`).test(query);
}

/**
 * Knowledge module: recupera soltanto contenuti approvati con fonte istituzionale.
 * Se nessun contenuto corrisponde, si astiene invece di generare testo.
 */
export function searchApproved(text: string): ApprovedContent[] {
  const q = normalize(text);
  if (q.trim().length < 3) return [];
  return APPROVED_CONTENT.filter((c) =>
    c.keywords.some((k) => keywordMatches(q, k)) || normalize(c.title).includes(q.trim()),
  );
}

export function sourceFor(content: ApprovedContent): SourceRecord | undefined {
  return SOURCES.find((s) => s.id === content.sourceId);
}
