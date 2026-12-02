import { ACTIVITIES, INTERESTS, PLACES } from '../data/demo';
import type { ActivityCatalogItem, CommunityActivity, DemoPlace, Persona } from '../types/contracts';
import { complementarySkills } from './reciprocity';

/** Community module: sceglie attività e luogo dal catalogo DEMO approvato, con regole fisse. */
export function chooseActivity(skillIds: string[]): ActivityCatalogItem {
  const scored = ACTIVITIES.filter((a) => a.skillIds.length > 0)
    .map((a) => ({ a, score: a.skillIds.filter((s) => skillIds.includes(s)).length }))
    .filter((x) => x.score >= 2)
    .sort((x, y) => y.score - x.score || x.a.id.localeCompare(y.a.id));
  const generic = ACTIVITIES.find((a) => a.id === 'act-scambio-generico');
  const chosen = scored[0]?.a ?? generic;
  if (!chosen) throw new Error('Catalogo attività DEMO vuoto');
  return chosen;
}

export function choosePlace(a: Persona, b: Persona): DemoPlace {
  const bothAcceptOnline =
    (a.preferredMode === 'online' || a.preferredMode === 'entrambi') &&
    (b.preferredMode === 'online' || b.preferredMode === 'entrambi');
  const someoneWantsOnlineOnly = a.preferredMode === 'online' || b.preferredMode === 'online';
  const modality = someoneWantsOnlineOnly && bothAcceptOnline ? 'online' : 'presenza';
  const place =
    PLACES.find((p) => p.modality === modality && (modality === 'online' || p.neighborhood === a.neighborhood)) ??
    PLACES.find((p) => p.modality === modality);
  if (!place) throw new Error('Catalogo luoghi DEMO vuoto');
  return place;
}

export function findActivity(id: string): ActivityCatalogItem | undefined {
  return ACTIVITIES.find((a) => a.id === id);
}

export function findPlace(id: string): DemoPlace | undefined {
  return PLACES.find((p) => p.id === id);
}

// --- Community Activity Engine -------------------------------------------------------------------

function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

export interface InterestReading {
  /** Interessi riconosciuti, dal più citato; al massimo 5. */
  interestIds: string[];
  /** Parole che hanno fatto scattare ciascun interesse: servono a spiegare il risultato. */
  matches: { interestId: string; word: string }[];
}

/**
 * Interpretazione A REGOLE degli interessi in un testo libero: una parola corrisponde a un interesse
 * se inizia con una delle sue radici (dizionario in data/demo.ts). Non è un modello AI.
 * Il risultato è sempre mostrato alla persona, che può correggerlo prima di pubblicare.
 */
export function interpretInterests(text: string): InterestReading {
  const counts = new Map<string, number>();
  const matches: InterestReading['matches'] = [];
  for (const word of normalizeWords(text)) {
    for (const interest of INTERESTS) {
      if (interest.stems.some((stem) => word.startsWith(stem))) {
        counts.set(interest.id, (counts.get(interest.id) ?? 0) + 1);
        matches.push({ interestId: interest.id, word });
      }
    }
  }
  const order = INTERESTS.map((i) => i.id);
  const interestIds = [...counts.keys()]
    .sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || order.indexOf(a) - order.indexOf(b))
    .slice(0, 5);
  return { interestIds, matches };
}

/** Competenze del catalogo collegate agli interessi di un'attività. */
export function skillsForInterests(interestIds: string[]): string[] {
  const out: string[] = [];
  for (const id of interestIds) {
    for (const skill of INTERESTS.find((i) => i.id === id)?.skillIds ?? []) if (!out.includes(skill)) out.push(skill);
  }
  return out;
}

/**
 * Spazio per un'attività di gruppo: solo spazi comunitari verificati, in presenza, senza barriere d'accesso,
 * con capienza sufficiente e orari di apertura.
 * Punteggio: adeguatezza agli interessi (il primo interesse conta doppio), poi stesso quartiere, poi id.
 */
export function chooseActivityPlace(
  interestIds: string[],
  capacity: number,
  neighborhood: string,
  places: DemoPlace[] = PLACES,
): DemoPlace | undefined {
  const suitability = (p: DemoPlace) =>
    interestIds.reduce((sum, id, i) => sum + ((p.suitableFor ?? []).includes(id) ? (i === 0 ? 2 : 1) : 0), 0);
  return places.filter(
    (p) =>
      p.communitySpace &&
      p.stepFree === true &&
      p.modality === 'presenza' &&
      (p.capacity ?? 0) >= capacity &&
      (p.openingHours ?? []).length > 0,
  ).sort(
    (a, b) =>
      suitability(b) - suitability(a) ||
      Number(b.neighborhood === neighborhood) - Number(a.neighborhood === neighborhood) ||
      a.id.localeCompare(b.id),
  )[0];
}

export interface ActivityMatch {
  sharedInterests: string[];
  canHelp: string[];
  canLearn: string[];
  score: number;
}

/**
 * Compatibilità persona-attività. Usa SOLO interessi dichiarati e competenze complementari.
 * Età, genere, aspetto, religione e stato di salute non entrano mai nel calcolo.
 */
export function matchActivity(persona: Persona, activity: CommunityActivity): ActivityMatch {
  const sharedInterests = activity.interestIds.filter((id) => persona.interests.includes(id));
  const { canHelp, canLearn } = complementarySkills(persona, activity.skillIds);
  return { sharedInterests, canHelp, canLearn, score: 2 * sharedInterests.length + canHelp.length + canLearn.length };
}
