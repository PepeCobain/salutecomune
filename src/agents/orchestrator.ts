import { skillLabel } from '../data/demo';
import type { AgentEvent, AgentModule, Persona, Proposal } from '../types/contracts';
import { chooseActivity, choosePlace } from './community';
import { screenRequest, validateConfirmation, type ScreenResult } from './guardian';
import { searchApproved } from './knowledge';
import { findReciprocalMatches } from './reciprocity';
import { findCommonSlots } from './scheduling';
import type { ApprovedContent } from '../types/contracts';

export interface World {
  personas: Persona[];
  proposals: Proposal[];
}

export interface StepResult<T = undefined> {
  proposals: Proposal[];
  events: AgentEvent[];
  result: T;
}

let counter = 0;
export function newId(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}`;
}

export class RunLog {
  readonly runId = newId('run');
  readonly events: AgentEvent[] = [];
  constructor(private readonly now: () => Date) {}
  add(module: AgentModule, action: string, resultCode: string): void {
    this.events.push({
      id: newId('evt'),
      runId: this.runId,
      module,
      mode: 'regole',
      action,
      resultCode,
      timestamp: this.now().toISOString(),
    });
  }
}

function busySlotsFor(world: World, ids: string[]) {
  return world.proposals
    .filter((p) => p.status === 'confermata' && p.participantIds.some((id) => ids.includes(id)))
    .map((p) => p.slot);
}

function isActivePair(p: Proposal, a: string, b: string): boolean {
  return (
    (p.status === 'proposta' || p.status === 'confermata') &&
    p.participantIds.includes(a) &&
    p.participantIds.includes(b)
  );
}

/** Rispetto della scelta: una coppia a cui la persona ha detto "Non ora" non viene riproposta in automatico. */
function isDeclinedPair(p: Proposal, a: string, b: string): boolean {
  return p.status === 'rifiutata' && p.participantIds.includes(a) && p.participantIds.includes(b);
}

/**
 * Orchestrator: coordina i moduli con regole fisse. Modalità AI disattivata:
 * nessun LLM, nessun accesso arbitrario a dati, file o rete.
 * Ogni nuova proposta nasce in stato "proposta" e richiede conferma esplicita.
 */
export function generateProposals(world: World, personaId: string, now: Date = new Date()): StepResult<number> {
  const log = new RunLog(() => now);
  const me = world.personas.find((p) => p.id === personaId);
  log.add('Orchestrator', 'avvio ricerca proposte', me ? 'OK' : 'PROFILO_ASSENTE');
  if (!me) return { proposals: world.proposals, events: log.events, result: 0 };

  const matches = findReciprocalMatches(me, world.personas);
  log.add('Reciprocity', 'confronto competenze offerte e cercate', `${matches.length}_ABBINAMENTI_RECIPROCI`);

  const created: Proposal[] = [];
  for (const m of matches.slice(0, 3)) {
    if (world.proposals.some((p) => isActivePair(p, me.id, m.other.id))) {
      log.add('Orchestrator', `coppia con ${m.other.name} già attiva`, 'SALTATA');
      continue;
    }
    if (world.proposals.some((p) => isDeclinedPair(p, me.id, m.other.id))) {
      log.add('Orchestrator', `proposta con ${m.other.name} non accettata in precedenza: non riproposta`, 'GIA_RIFIUTATA');
      continue;
    }
    const busy = busySlotsFor(world, [me.id, m.other.id]);
    const slots = findCommonSlots(me, m.other, busy, now, 3);
    log.add('Scheduling', `fasce comuni con ${m.other.name}`, `${slots.length}_FASCE`);
    const first = slots[0];
    if (!first) continue;
    const activity = chooseActivity([...m.gives, ...m.receives]);
    const place = choosePlace(me, m.other);
    log.add('Community', 'scelta attività e luogo dal catalogo DEMO', `${activity.id}|${place.id}`);
    created.push({
      id: newId('prop'),
      participantIds: [me.id, m.other.id],
      activityId: activity.id,
      placeId: place.id,
      slot: first,
      reciprocalReasons: [
        `${me.name} può insegnare: ${m.gives.map(skillLabel).join(', ')}.`,
        `${m.other.name} può insegnare: ${m.receives.map(skillLabel).join(', ')}.`,
      ],
      alternatives: slots.slice(1),
      status: 'proposta',
      createdAt: now.toISOString(),
    });
  }
  log.add('Guardian', 'nuove proposte in attesa di conferma esplicita', `${created.length}_PROPOSTE`);
  return { proposals: [...world.proposals, ...created], events: log.events, result: created.length };
}

export type ConfirmCode = ReturnType<typeof validateConfirmation>['code'] | 'NOT_FOUND';

export function confirmProposal(world: World, proposalId: string, now: Date = new Date()): StepResult<ConfirmCode> {
  const log = new RunLog(() => now);
  const proposal = world.proposals.find((p) => p.id === proposalId);
  if (!proposal) {
    log.add('Guardian', 'conferma proposta', 'NOT_FOUND');
    return { proposals: world.proposals, events: log.events, result: 'NOT_FOUND' };
  }
  const check = validateConfirmation(proposal, world.personas, world.proposals);
  log.add('Guardian', 'controllo partecipanti, schema e sovrapposizioni', check.code);
  if (!check.ok) return { proposals: world.proposals, events: log.events, result: check.code };
  log.add('Orchestrator', 'inserimento in agenda dopo conferma esplicita', 'CONFERMATA');
  return {
    proposals: world.proposals.map((p) =>
      p.id === proposalId ? { ...p, status: 'confermata', confirmedAt: now.toISOString() } : p,
    ),
    events: log.events,
    result: 'OK',
  };
}

export function declineProposal(world: World, proposalId: string, now: Date = new Date()): StepResult {
  const log = new RunLog(() => now);
  log.add('Orchestrator', 'proposta non accettata', 'RIFIUTATA');
  return {
    proposals: world.proposals.map((p) =>
      p.id === proposalId && p.status === 'proposta' ? { ...p, status: 'rifiutata' } : p,
    ),
    events: log.events,
    result: undefined,
  };
}

/**
 * Riprogrammazione: annulla l'impegno confermato e prepara una nuova proposta
 * sulla prima alternativa libera. La nuova proposta va confermata di nuovo.
 */
export function rescheduleProposal(world: World, proposalId: string, now: Date = new Date()): StepResult<boolean> {
  const log = new RunLog(() => now);
  const old = world.proposals.find((p) => p.id === proposalId && p.status === 'confermata');
  if (!old) {
    log.add('Orchestrator', 'riprogrammazione', 'NOT_FOUND');
    return { proposals: world.proposals, events: log.events, result: false };
  }
  const cancelled = world.proposals.map((p) => (p.id === old.id ? { ...p, status: 'annullata' as const } : p));
  log.add('Orchestrator', 'impegno annullato su richiesta', 'ANNULLATA');

  const [aId, bId] = old.participantIds;
  const a = world.personas.find((p) => p.id === aId);
  const b = world.personas.find((p) => p.id === bId);
  if (!a || !b) return { proposals: cancelled, events: log.events, result: false };

  const busy = cancelled
    .filter((p) => p.status === 'confermata' && p.participantIds.some((id) => id === aId || id === bId))
    .map((p) => p.slot);
  const candidates = findCommonSlots(a, b, [...busy, old.slot], now, 4);
  log.add('Scheduling', 'ricerca alternativa senza sovrapposizioni', `${candidates.length}_FASCE`);
  const next = candidates[0];
  if (!next) return { proposals: cancelled, events: log.events, result: false };

  const replacement: Proposal = {
    ...old,
    id: newId('prop'),
    slot: next,
    alternatives: candidates.slice(1),
    status: 'proposta',
    createdAt: now.toISOString(),
    confirmedAt: undefined,
    replacesProposalId: old.id,
  };
  log.add('Guardian', 'nuova proposta non confermata automaticamente', 'IN_ATTESA_CONFERMA');
  return { proposals: [...cancelled, replacement], events: log.events, result: true };
}

export interface AskResult {
  screen: ScreenResult;
  contents: ApprovedContent[];
}

/** Il testo della domanda non viene salvato: nel registro restano solo modulo, azione ed esito. */
export function askQuestion(text: string, now: Date = new Date()): { events: AgentEvent[]; result: AskResult } {
  const log = new RunLog(() => now);
  const screen = screenRequest(text);
  log.add('Guardian', 'controllo della richiesta', screen.category.toUpperCase());
  if (!screen.allowed) {
    const contents = screen.category === 'emergenza' ? searchApproved('emergenza') : [];
    return { events: log.events, result: { screen, contents } };
  }
  const contents = searchApproved(text);
  log.add('Knowledge', 'ricerca tra i contenuti approvati', contents.length ? `${contents.length}_CONTENUTI` : 'ASTENSIONE');
  return { events: log.events, result: { screen, contents } };
}
