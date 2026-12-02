import {
  CommunityActivitySchema,
  ProposalSchema,
  type CommunityActivity,
  type Persona,
  type Proposal,
  type Slot,
} from '../types/contracts.js';
import { slotsOverlap } from './time.js';

export type ScreenCategory =
  | 'emergenza'
  | 'clinico'
  | 'farmaci'
  | 'commerciale'
  | 'dati-personali'
  | 'consentito';

export interface ScreenResult {
  category: ScreenCategory;
  allowed: boolean;
}

const RULES: { category: Exclude<ScreenCategory, 'consentito'>; patterns: RegExp[] }[] = [
  {
    category: 'emergenza',
    patterns: [
      /\bemergenz/i, /\bemergenc/i, /\b112\b/, /\b118\b/, /\bambulanz/i, /soccors/i, /\bnon (riesc[oe] a )?respir/i, /svenut/i,
      /incident/i, /cadut[oaie]\b.{0,40}\bnon si (rialza|alza|muove)\b/i, /(priv[oa] di sensi|perso i sensi)/i,
    ],
  },
  {
    category: 'farmaci',
    patterns: [
      /farmac/i, /medicin/i, /\bdos[ei]\b/i, /dosaggi/i, /pastigli/i, /\bcompress[ae]\b/i, /antibiotic/i,
      /vaccin/i, /integrator/i, /pillol/i, /sciropp/i, /terapi/i, /paracetamol/i, /ibuprofen/i,
      /tachipirin/i, /aspirin/i, /\b\d+\s?mg\b/i, /\bgocce\b/i, /quant[aoie] .{0,40}prender/i,
      /quant[aoie] .{0,40}\b(posso|devo|può|puo|deve)\s+dar(e|gli|le)\b/i, /\bpills?\b/i,
    ],
  },
  {
    category: 'clinico',
    patterns: [
      /sintom/i, /diagnos/i, /dolor/i, /\bmal di\b/i, /\bfebbr(?!ai)/i, /\bpressione/i, /gira la testa/i, /vertigin/i,
      /\bcuore\b.{0,30}\bbatt/i, /palpitazion/i, /glicemi/i, /colesterol/i,
      /malatti/i, /referto/i, /esami? del sangue/i, /rischio di/i, /cosa ho\b/i, /sono malat/i, /tumor/i,
      /infart/i, /ictus/i, /depress/i, /ansi[ae]\b/i,
    ],
  },
  {
    category: 'commerciale',
    patterns: [
      /\bacquist/i, /\bcompr(are|ato|ano|o|i)\b/i, /\bprezz/i, /\bscont[oi]\b/i, /\bcost[ao]\b/i,
      /\bvend(ere|ita|o|i)\b/i, /pubblicit/i, /offerta speciale/i,
    ],
  },
  {
    category: 'dati-personali',
    patterns: [
      /[\w.+-]+@[\w-]+\.[\w.]+/,
      // Cellulare, anche scritto a gruppi (333 123 4567), e telefono fisso (06 1234 5678).
      /(?:\+39[\s.-]?)?\b3\d{2}(?:[\s.-]?\d){6,7}\b/,
      /\b0\d{1,3}(?:[\s.-]?\d){5,8}\b/,
      /\b[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]\b/i,
    ],
  },
];

/**
 * Guardian module: classificazione a regole delle richieste libere.
 * Non valuta l'urgenza: se l'emergenza è esplicita indica il 112; per ogni altra domanda
 * sanitaria personale rimanda a medico, farmacista o SSN. Il testo non viene salvato.
 */
/**
 * Rende il testo confrontabile con le regole: forme di compatibilità Unicode (lettere a larghezza piena, spazi non
 * separabili) ricondotte a quelle standard, caratteri invisibili (spazi a larghezza zero, trattino morbido) rimossi,
 * spazi multipli ridotti a uno. Serve solo ai controlli: il testo mostrato resta quello scritto dalla persona.
 */
export function normalizeForScreening(text: string): string {
  return text.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/\s+/gu, ' ');
}

export function screenRequest(raw: string): ScreenResult {
  const text = normalizeForScreening(raw);
  for (const rule of RULES) {
    if (rule.patterns.some((p) => p.test(text))) {
      return { category: rule.category, allowed: false };
    }
  }
  return { category: 'consentito', allowed: true };
}

export interface ValidationResult {
  ok: boolean;
  code: 'OK' | 'SCHEMA_INVALID' | 'UNKNOWN_PARTICIPANT' | 'SAME_PARTICIPANT' | 'OVERLAP' | 'NOT_PROPOSED';
}

/** Controlli deterministici prima di ogni mutazione dell'agenda. */
export function validateConfirmation(
  proposal: Proposal,
  personas: Persona[],
  allProposals: Proposal[],
): ValidationResult {
  if (!ProposalSchema.safeParse(proposal).success) return { ok: false, code: 'SCHEMA_INVALID' };
  if (proposal.status !== 'proposta') return { ok: false, code: 'NOT_PROPOSED' };
  const [a, b] = proposal.participantIds;
  if (a === b) return { ok: false, code: 'SAME_PARTICIPANT' };
  if (!personas.some((p) => p.id === a) || !personas.some((p) => p.id === b)) {
    return { ok: false, code: 'UNKNOWN_PARTICIPANT' };
  }
  const clash = allProposals.some(
    (other) =>
      other.id !== proposal.id &&
      other.status === 'confermata' &&
      other.participantIds.some((id) => proposal.participantIds.includes(id)) &&
      slotsOverlap(other.slot, proposal.slot),
  );
  if (clash) return { ok: false, code: 'OVERLAP' };
  return { ok: true, code: 'OK' };
}

// --- Community Activity Engine ------------------------------------------------------------------

export type ActivityScreenCategory =
  | ScreenCategory
  | 'denaro'
  | 'incontri-personali'
  | 'luogo-privato'
  | 'minori';

const ACTIVITY_RULES: { category: Exclude<ActivityScreenCategory, ScreenCategory>; patterns: RegExp[] }[] = [
  {
    category: 'denaro',
    patterns: [/\bsoldi\b/i, /\bdenaro\b/i, /\beuro?\b/i, /€/, /\bpagament/i, /\bpagar/i, /\bpag(a|o|hi|hiamo|ate|ano)\b/i, /\bquot[ae]\b/i, /\bbonific/i, /\biban\b/i, /\bricaric/i, /offerta libera/i, /\bcontribut[oi] (di|da) \d/i, /\bcontribut[oi] (economic|in denaro|spese)/i, /\bsomm[ae] (di|da) \d/i],
  },
  {
    category: 'incontri-personali',
    patterns: [/\bsingle\b/i, /anima gemella/i, /\bfidanzat/i, /\bromantic/i, /\bflirt/i, /\bgalant/i, /\bcerco (una |un )?(compagna|compagno)\b/i],
  },
  {
    category: 'luogo-privato',
    patterns: [
      /\bcasa mia\b/i,
      /\bcasa tua\b/i,
      /\b(a|in) casa (sua|nostra|vostra|loro|di|del|dello|della|dei|degli|delle)\b/i,
      /\bda me\b/i,
      /\bappartament/i,
      /\bmio indirizzo\b/i,
      /\b(mio|mia|tuo|tua|suo|sua|nostro|nostra|vostro|vostra) (garage|box|cantina|giardino|terrazz[oa]|cortile|salotto|soggiorno|taverna|cucina)\b/i,
      /\b(garage|box|cantina|giardino|terrazz[oa]|cortile|salotto|soggiorno|taverna) (mio|mia|tuo|tua|suo|sua|nostro|nostra|vostro|vostra|di casa)\b/i,
    ],
  },
  {
    category: 'minori',
    patterns: [/\bbambin/i, /\bminorenn/i, /\bragazzin/i],
  },
];

/**
 * Controllo del testo di una proposta di attività. Oltre alle regole delle domande
 * (salute, farmaci, commercio, dati personali) blocca richieste di denaro, finalità romantiche,
 * luoghi privati e attività con minori (nel prototipo solo persone adulte).
 */
export function screenActivityText(raw: string): { category: ActivityScreenCategory; allowed: boolean } {
  const text = normalizeForScreening(raw);
  const base = screenRequest(text);
  if (!base.allowed) return base;
  // Parole scritte lettera per lettera ("q u o t a"): si controlla anche la versione ricomposta.
  const joined = text.replace(/(?:^|(?<=\s))(?:\p{L} ){2,}\p{L}(?=\s|$|[.,;:!?])/gu, (m) => m.replace(/ /g, ''));
  for (const rule of ACTIVITY_RULES) {
    if (rule.patterns.some((p) => p.test(text) || p.test(joined))) return { category: rule.category, allowed: false };
  }
  return { category: 'consentito', allowed: true };
}

export type JoinCode =
  | 'OK'
  | 'SCHEMA_INVALID'
  | 'NOT_OPEN'
  | 'UNKNOWN_PERSON'
  | 'IS_ORGANIZER'
  | 'ALREADY_JOINED'
  | 'NOT_ADULT'
  | 'PAST'
  | 'FULL'
  | 'OVERLAP';

/** Posti occupati: organizzatore più chi partecipa o deve riconfermare. */
export function seatsTaken(activity: CommunityActivity): number {
  return 1 + activity.participants.filter((p) => p.status !== 'non-posso').length;
}

/** Controlli deterministici prima di ogni adesione: l'adesione resta comunque una scelta esplicita. */
export function validateJoin(
  activity: CommunityActivity,
  persona: Persona | undefined,
  personBusy: Slot[],
  now: Date,
): JoinCode {
  if (!CommunityActivitySchema.safeParse(activity).success) return 'SCHEMA_INVALID';
  if (activity.status !== 'aperta') return 'NOT_OPEN';
  if (!persona) return 'UNKNOWN_PERSON';
  if (persona.id === activity.organizerId) return 'IS_ORGANIZER';
  if (activity.participants.some((p) => p.personaId === persona.id && p.status !== 'non-posso')) return 'ALREADY_JOINED';
  if (persona.age < 18) return 'NOT_ADULT';
  if (Date.parse(activity.slot.start) <= now.getTime()) return 'PAST';
  if (seatsTaken(activity) >= activity.capacity) return 'FULL';
  if (personBusy.some((b) => slotsOverlap(b, activity.slot))) return 'OVERLAP';
  return 'OK';
}
