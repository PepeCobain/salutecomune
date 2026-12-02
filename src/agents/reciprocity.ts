import type { Persona } from '../types/contracts';

export interface ReciprocalMatch {
  other: Persona;
  /** Competenze che la persona corrente può offrire all'altra. */
  gives: string[];
  /** Competenze che l'altra persona può offrire alla persona corrente. */
  receives: string[];
}

function intersect(a: string[], b: string[]): string[] {
  return a.filter((x) => b.includes(x));
}

/**
 * Reciprocity module: abbinamento deterministico basato solo su competenze offerte e cercate.
 * Una coppia è proposta solo se lo scambio va in entrambe le direzioni.
 * Nessun dato sanitario, nessun punteggio di salute, nessuna inferenza su fragilità o emozioni.
 */
export function findReciprocalMatches(me: Persona, others: Persona[]): ReciprocalMatch[] {
  return others
    .filter((o) => o.id !== me.id)
    .map((other) => ({
      other,
      gives: intersect(me.offers, other.seeks),
      receives: intersect(other.offers, me.seeks),
    }))
    .filter((m) => m.gives.length > 0 && m.receives.length > 0)
    .sort(
      (a, b) =>
        b.gives.length + b.receives.length - (a.gives.length + a.receives.length) ||
        a.other.name.localeCompare(b.other.name, 'it'),
    );
}

/**
 * Competenze complementari tra una persona e un'attività: cosa può offrire e cosa può imparare.
 * Serve solo a spiegare un suggerimento: la reciprocità non è mai un requisito per partecipare.
 */
export function complementarySkills(persona: Persona, activitySkillIds: string[]): { canHelp: string[]; canLearn: string[] } {
  return { canHelp: intersect(persona.offers, activitySkillIds), canLearn: intersect(persona.seeks, activitySkillIds) };
}
