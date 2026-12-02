/**
 * Orchestrator — percorso "Activity First": proposta, adesione, settimana, riprogrammazione, segnalazione.
 * Fa parte del modulo Orchestrator esistente (nessun nuovo agente). Tutte le regole sono deterministiche:
 * le persone propongono e aderiscono, il motore verifica fattibilità e sicurezza, nulla avviene senza conferma.
 */
import { PERSONAS, SEED_ACTIVITIES } from '../data/demo';
import {
  CommunityActivitySchema,
  ReportSchema,
  type AgentEvent,
  type CommunityActivity,
  type Persona,
  type Report,
  type ReportReason,
  type Slot,
  type StructuredMessage,
} from '../types/contracts';
import { chooseActivityPlace, findPlace, interpretInterests, matchActivity, skillsForInterests, type ActivityMatch, type InterestReading } from './community';
import { screenActivityText, seatsTaken, validateJoin, type ActivityScreenCategory, type JoinCode } from './guardian';
import { RunLog, newId } from './orchestrator';
import { coversSlot, findGroupSlots } from './scheduling';
import { slotsOverlap } from './time';

export interface ActivityWorld {
  personas: Persona[];
  activities: CommunityActivity[];
  reports: Report[];
}

export interface ActivityStep<T> {
  activities: CommunityActivity[];
  reports: Report[];
  events: AgentEvent[];
  result: T;
}

const step = <T,>(world: ActivityWorld, log: RunLog, result: T, activities = world.activities, reports = world.reports): ActivityStep<T> => ({
  activities,
  reports,
  events: log.events,
  result,
});

/** Impegni di una persona: attività che organizza o a cui partecipa (anche da riconfermare). */
export function busySlotsOf(activities: CommunityActivity[], personaId: string, excludeId?: string): Slot[] {
  return activities
    .filter(
      (a) =>
        a.id !== excludeId &&
        a.status === 'aperta' &&
        (a.organizerId === personaId || a.participants.some((p) => p.personaId === personaId && p.status !== 'non-posso')),
    )
    .map((a) => a.slot);
}

function isAdult(p: Persona): boolean {
  return p.age >= 18;
}

/** Persone con almeno un interesse in comune con l'attività (organizzatore escluso). Mai usato per mostrare nomi. */
function compatiblePeople(world: ActivityWorld, interestIds: string[], organizerId: string): Persona[] {
  return world.personas.filter((p) => p.id !== organizerId && isAdult(p) && p.interests.some((i) => interestIds.includes(i)));
}

function freeAt(world: ActivityWorld, people: Persona[], slot: Slot, excludeId?: string): Persona[] {
  return people.filter(
    (p) => coversSlot(p.availability, slot) && !busySlotsOf(world.activities, p.id, excludeId).some((b) => slotsOverlap(b, slot)),
  );
}

// --- Proposta ------------------------------------------------------------------------------------

export interface ActivityDraftInput {
  organizerId: string;
  title: string;
  description: string;
  /** Interessi confermati dalla persona; se assenti si usano quelli riconosciuti dal testo. */
  interestIds?: string[];
  capacity: number;
  recurring: boolean;
}

export type PreviewCode = 'PROFILO_ASSENTE' | 'TESTO_NON_AMMESSO' | 'SENZA_INTERESSI' | 'NESSUNO_SPAZIO' | 'NESSUN_ORARIO' | 'SCHEMA_INVALID';

export type ActivityPreview =
  | { ok: true; activity: CommunityActivity; reading: InterestReading; compatibleCount: number; freeCount: number }
  | { ok: false; code: PreviewCode; category?: ActivityScreenCategory; reading?: InterestReading };

/**
 * Prepara una proposta SENZA pubblicarla: Guardian controlla il testo, Community interpreta gli interessi
 * e sceglie lo spazio, Scheduling propone l'orario in cui può esserci più gente con interessi compatibili.
 */
export function previewActivity(world: ActivityWorld, input: ActivityDraftInput, now: Date = new Date()): ActivityStep<ActivityPreview> {
  const log = new RunLog(() => now);
  const organizer = world.personas.find((p) => p.id === input.organizerId);
  if (!organizer) {
    log.add('Orchestrator', 'preparazione proposta di attività', 'PROFILO_ASSENTE');
    return step(world, log, { ok: false, code: 'PROFILO_ASSENTE' });
  }
  const screen = screenActivityText(`${input.title}\n${input.description}`);
  log.add('Guardian', 'controllo del testo della proposta', screen.category.toUpperCase());
  if (!screen.allowed) return step(world, log, { ok: false, code: 'TESTO_NON_AMMESSO', category: screen.category });

  const reading = interpretInterests(`${input.title} ${input.description}`);
  const interestIds = (input.interestIds?.length ? input.interestIds : reading.interestIds).slice(0, 5);
  log.add('Community', 'interpretazione a regole degli interessi', interestIds.length ? `${interestIds.length}_INTERESSI` : 'NESSUN_INTERESSE');
  if (interestIds.length === 0) return step(world, log, { ok: false, code: 'SENZA_INTERESSI', reading });

  const place = chooseActivityPlace(interestIds, input.capacity, organizer.neighborhood);
  log.add('Community', 'scelta di uno spazio comunitario adatto e senza barriere', place ? place.id : 'NESSUNO_SPAZIO');
  if (!place) return step(world, log, { ok: false, code: 'NESSUNO_SPAZIO', reading });

  const candidates = findGroupSlots([organizer.availability, place.openingHours ?? []], busySlotsOf(world.activities, organizer.id), now, 6);
  const compatible = compatiblePeople(world, interestIds, organizer.id);
  const ranked = candidates
    .map((slot) => ({ slot, free: freeAt(world, compatible, slot).length }))
    .sort((a, b) => b.free - a.free || a.slot.start.localeCompare(b.slot.start));
  log.add('Scheduling', "orari comuni tra chi propone e l'apertura dello spazio", `${candidates.length}_FASCE`);
  const best = ranked[0];
  if (!best) return step(world, log, { ok: false, code: 'NESSUN_ORARIO', reading });

  const activity: CommunityActivity = {
    id: newId('att'),
    organizerId: organizer.id,
    title: input.title.trim(),
    description: input.description.trim(),
    interestIds,
    skillIds: skillsForInterests(interestIds),
    placeId: place.id,
    slot: best.slot,
    alternatives: candidates.filter((c) => c.start !== best.slot.start).slice(0, 3),
    capacity: input.capacity,
    recurring: input.recurring,
    participants: [],
    status: 'aperta',
    createdAt: now.toISOString(),
  };
  if (!CommunityActivitySchema.safeParse(activity).success) {
    log.add('Guardian', 'validazione della proposta', 'SCHEMA_INVALID');
    return step(world, log, { ok: false, code: 'SCHEMA_INVALID', reading });
  }
  log.add('Orchestrator', 'anteprima pronta: in attesa della conferma di chi propone', 'IN_ATTESA_CONFERMA');
  return step(world, log, { ok: true, activity, reading, compatibleCount: compatible.length, freeCount: best.free });
}

export type PublishCode = 'OK' | 'SCHEMA_INVALID' | 'TESTO_NON_AMMESSO' | 'SPAZIO_NON_VALIDO' | 'OVERLAP' | 'PROFILO_ASSENTE';

/** Pubblica dopo la conferma esplicita di chi propone. Ripete i controlli: l'anteprima potrebbe essere stata alterata. */
export function publishActivity(world: ActivityWorld, activity: CommunityActivity, now: Date = new Date()): ActivityStep<PublishCode> {
  const log = new RunLog(() => now);
  const fail = (code: PublishCode) => {
    log.add('Guardian', 'controlli prima della pubblicazione', code);
    return step(world, log, code);
  };
  if (!CommunityActivitySchema.safeParse(activity).success) return fail('SCHEMA_INVALID');
  const organizer = world.personas.find((p) => p.id === activity.organizerId);
  if (!organizer) return fail('PROFILO_ASSENTE');
  if (!screenActivityText(`${activity.title}\n${activity.description}`).allowed) return fail('TESTO_NON_AMMESSO');
  const place = findPlace(activity.placeId);
  if (!place?.communitySpace || (place.capacity ?? 0) < activity.capacity || !coversSlot(place.openingHours ?? [], activity.slot)) {
    return fail('SPAZIO_NON_VALIDO');
  }
  if (busySlotsOf(world.activities, organizer.id).some((b) => slotsOverlap(b, activity.slot))) return fail('OVERLAP');
  log.add('Guardian', 'controlli prima della pubblicazione', 'OK');
  log.add('Orchestrator', 'attività pubblicata dopo conferma esplicita', 'PUBBLICATA');
  return step(world, log, 'OK', [...world.activities.filter((a) => a.id !== activity.id), { ...activity, participants: [], status: 'aperta' }]);
}

// --- Esplora -------------------------------------------------------------------------------------

export interface Suggestion extends ActivityMatch {
  activity: CommunityActivity;
  freeSeats: number;
  joined: boolean;
  /** Lo spazio è nel quartiere della persona: condizione per stare tra le "Suggerite". */
  sameNeighborhood: boolean;
}

/**
 * Esplora: tutte le attività aperte e future del quartiere, eccetto le proprie e quelle segnalate.
 * "Suggerite" = almeno un interesse in comune o una competenza complementare. Ordine: punteggio, data, titolo.
 */
export function exploreActivities(world: ActivityWorld, personaId: string, now: Date = new Date()): { suggested: Suggestion[]; others: Suggestion[] } {
  const me = world.personas.find((p) => p.id === personaId);
  if (!me) return { suggested: [], others: [] };
  const myReports = world.reports.filter((r) => r.reporterId === personaId);
  const hiddenOrganizers = myReports.filter((r) => r.hideOrganizer).map((r) => r.organizerId);
  const visible = world.activities.filter(
    (a) =>
      a.status === 'aperta' &&
      a.organizerId !== personaId &&
      Date.parse(a.slot.start) > now.getTime() &&
      !myReports.some((r) => r.activityId === a.id) &&
      !hiddenOrganizers.includes(a.organizerId),
  );
  const all = visible
    .map((activity): Suggestion => ({
      activity,
      ...matchActivity(me, activity),
      freeSeats: Math.max(0, activity.capacity - seatsTaken(activity)),
      joined: activity.participants.some((p) => p.personaId === personaId && p.status !== 'non-posso'),
      sameNeighborhood: findPlace(activity.placeId)?.neighborhood === me.neighborhood,
    }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.activity.slot.start.localeCompare(b.activity.slot.start) ||
        a.activity.title.localeCompare(b.activity.title, 'it'),
    );
  return {
    suggested: all.filter((s) => s.score > 0 && s.sameNeighborhood),
    others: all.filter((s) => !(s.score > 0 && s.sameNeighborhood)),
  };
}

// --- Adesione e comunicazioni strutturate -------------------------------------------------------

/** Adesione dopo conferma esplicita della persona. */
export function joinActivity(world: ActivityWorld, activityId: string, personaId: string, now: Date = new Date()): ActivityStep<JoinCode | 'NOT_FOUND'> {
  const log = new RunLog(() => now);
  const activity = world.activities.find((a) => a.id === activityId);
  if (!activity) {
    log.add('Guardian', 'controllo adesione', 'NOT_FOUND');
    return step(world, log, 'NOT_FOUND');
  }
  const persona = world.personas.find((p) => p.id === personaId);
  const code = validateJoin(activity, persona, busySlotsOf(world.activities, personaId, activityId), now);
  log.add('Guardian', 'controllo adesione: posti, maggiore età, sovrapposizioni', code);
  if (code !== 'OK') return step(world, log, code);
  const updated: CommunityActivity = {
    ...activity,
    participants: [
      ...activity.participants.filter((p) => p.personaId !== personaId),
      { personaId, status: 'partecipo', messages: [], updatedAt: now.toISOString() },
    ],
  };
  log.add('Orchestrator', 'adesione registrata dopo conferma esplicita', 'PARTECIPO');
  return step(world, log, code, world.activities.map((a) => (a.id === activityId ? updated : a)));
}

function updateParticipant(
  world: ActivityWorld,
  activityId: string,
  personaId: string,
  change: (p: CommunityActivity['participants'][number]) => CommunityActivity['participants'][number],
): CommunityActivity[] | null {
  const activity = world.activities.find((a) => a.id === activityId);
  if (!activity || !activity.participants.some((p) => p.personaId === personaId)) return null;
  return world.activities.map((a) =>
    a.id === activityId ? { ...a, participants: a.participants.map((p) => (p.personaId === personaId ? change(p) : p)) } : a,
  );
}

/** "Non posso partecipare": libera il posto. */
export function leaveActivity(world: ActivityWorld, activityId: string, personaId: string, now: Date = new Date()): ActivityStep<boolean> {
  const log = new RunLog(() => now);
  const next = updateParticipant(world, activityId, personaId, (p) => ({ ...p, status: 'non-posso', updatedAt: now.toISOString() }));
  log.add('Orchestrator', 'partecipazione ritirata dalla persona', next ? 'NON_POSSO' : 'NOT_FOUND');
  return next ? step(world, log, true, next) : step(world, log, false);
}

/** Dopo un cambio di orario: la persona conferma di esserci ancora. */
export function reconfirmParticipation(world: ActivityWorld, activityId: string, personaId: string, now: Date = new Date()): ActivityStep<'OK' | 'OVERLAP' | 'NOT_FOUND'> {
  const log = new RunLog(() => now);
  const activity = world.activities.find((a) => a.id === activityId);
  const part = activity?.participants.find((p) => p.personaId === personaId && p.status === 'da-riconfermare');
  if (!activity || !part) {
    log.add('Guardian', 'riconferma della partecipazione', 'NOT_FOUND');
    return step(world, log, 'NOT_FOUND');
  }
  if (busySlotsOf(world.activities, personaId, activityId).some((b) => slotsOverlap(b, activity.slot))) {
    log.add('Guardian', 'riconferma della partecipazione', 'OVERLAP');
    return step(world, log, 'OVERLAP');
  }
  const next = updateParticipant(world, activityId, personaId, (p) => ({ ...p, status: 'partecipo', updatedAt: now.toISOString() }));
  log.add('Orchestrator', 'partecipazione riconfermata dalla persona', 'PARTECIPO');
  return step(world, log, 'OK', next ?? world.activities);
}

/** Comunicazioni strutturate verso chi organizza: nessun testo libero, nessuna chat privata. */
export function toggleStructuredMessage(
  world: ActivityWorld,
  activityId: string,
  personaId: string,
  message: StructuredMessage,
  now: Date = new Date(),
): ActivityStep<boolean> {
  const log = new RunLog(() => now);
  const next = updateParticipant(world, activityId, personaId, (p) => ({
    ...p,
    messages: p.messages.includes(message) ? p.messages.filter((m) => m !== message) : [...p.messages, message],
    updatedAt: now.toISOString(),
  }));
  log.add('Orchestrator', 'comunicazione strutturata a chi organizza', next ? message.toUpperCase() : 'NOT_FOUND');
  return next ? step(world, log, true, next) : step(world, log, false);
}

// --- Organizzazione ------------------------------------------------------------------------------

/**
 * Cambio di orario deciso da chi organizza: nuova fascia compatibile con organizzatore, partecipanti e spazio.
 * Chi partecipava deve riconfermare: nessuno viene spostato senza il suo consenso.
 */
export function rescheduleActivity(world: ActivityWorld, activityId: string, organizerId: string, now: Date = new Date()): ActivityStep<boolean> {
  const log = new RunLog(() => now);
  const activity = world.activities.find((a) => a.id === activityId && a.organizerId === organizerId && a.status === 'aperta');
  const place = activity && findPlace(activity.placeId);
  const organizer = world.personas.find((p) => p.id === organizerId);
  if (!activity || !place || !organizer) {
    log.add('Orchestrator', 'cambio di orario', 'NOT_FOUND');
    return step(world, log, false);
  }
  const people = activity.participants
    .filter((p) => p.status !== 'non-posso')
    .map((p) => world.personas.find((x) => x.id === p.personaId))
    .filter((p): p is Persona => Boolean(p));
  const busy = [organizer, ...people].flatMap((p) => busySlotsOf(world.activities, p.id, activityId));
  const windows = [organizer.availability, place.openingHours ?? []];
  let candidates = findGroupSlots([...windows, ...people.map((p) => p.availability)], [...busy, activity.slot], now, 4);
  let basis = 'TUTTI';
  if (candidates.length === 0) {
    // Nessuna fascia comune a tutti: si propone comunque un orario e ciascuno decide se riconfermare.
    candidates = findGroupSlots(windows, [...busy, activity.slot], now, 4);
    basis = 'ORGANIZZATORE_E_SPAZIO';
  }
  log.add('Scheduling', 'ricerca di un nuovo orario senza sovrapposizioni', `${candidates.length}_FASCE_${basis}`);
  const next = candidates[0];
  if (!next) return step(world, log, false);
  const updated: CommunityActivity = {
    ...activity,
    rescheduledFrom: activity.slot,
    slot: next,
    alternatives: candidates.slice(1),
    participants: activity.participants.map((p) =>
      p.status === 'non-posso'
        ? p
        : { ...p, status: 'da-riconfermare', messages: p.messages.filter((m) => m !== 'altro-orario'), updatedAt: now.toISOString() },
    ),
  };
  log.add('Guardian', 'i partecipanti devono riconfermare il nuovo orario', 'DA_RICONFERMARE');
  return step(world, log, true, world.activities.map((a) => (a.id === activityId ? updated : a)));
}

export function cancelActivity(world: ActivityWorld, activityId: string, organizerId: string, now: Date = new Date()): ActivityStep<boolean> {
  const log = new RunLog(() => now);
  const ok = world.activities.some((a) => a.id === activityId && a.organizerId === organizerId && a.status === 'aperta');
  log.add('Orchestrator', 'attività annullata da chi la organizza', ok ? 'ANNULLATA' : 'NOT_FOUND');
  return ok
    ? step(world, log, true, world.activities.map((a) => (a.id === activityId ? { ...a, status: 'annullata' as const } : a)))
    : step(world, log, false);
}

// --- Segnalazioni --------------------------------------------------------------------------------

/** Segnalazione per la moderazione umana. Nella demo non esiste un moderatore reale: resta "in attesa". */
export function reportActivity(
  world: ActivityWorld,
  activityId: string,
  reporterId: string,
  reason: ReportReason,
  hideOrganizer: boolean,
  now: Date = new Date(),
): ActivityStep<boolean> {
  const log = new RunLog(() => now);
  const activity = world.activities.find((a) => a.id === activityId);
  if (!activity || activity.organizerId === reporterId) {
    log.add('Guardian', 'segnalazione', 'NOT_FOUND');
    return step(world, log, false);
  }
  const report: Report = {
    id: newId('rep'),
    activityId,
    organizerId: activity.organizerId,
    reporterId,
    reason,
    hideOrganizer,
    status: 'in-attesa-moderazione',
    createdAt: now.toISOString(),
  };
  if (!ReportSchema.safeParse(report).success) {
    log.add('Guardian', 'segnalazione', 'SCHEMA_INVALID');
    return step(world, log, false);
  }
  log.add('Guardian', 'segnalazione inviata alla moderazione umana', 'IN_ATTESA_MODERAZIONE');
  return step(world, log, true, world.activities, [...world.reports, report]);
}

// --- La mia settimana ----------------------------------------------------------------------------

export interface WeekEntry {
  activity: CommunityActivity;
  role: 'organizzo' | 'partecipo' | 'da-riconfermare' | 'annullata';
}

export function myActivities(world: ActivityWorld, personaId: string, now: Date = new Date()): WeekEntry[] {
  return world.activities
    .filter((a) => (a.status === 'aperta' || a.status === 'annullata') && Date.parse(a.slot.end) > now.getTime())
    .flatMap((activity): WeekEntry[] => {
      const p = activity.participants.find((x) => x.personaId === personaId);
      if (activity.status === 'annullata') {
        // Chi partecipava viene informato; chi organizza l'ha annullata e non la rivede.
        return p && p.status !== 'non-posso' ? [{ activity, role: 'annullata' }] : [];
      }
      if (activity.organizerId === personaId) return [{ activity, role: 'organizzo' }];
      if (p?.status === 'partecipo') return [{ activity, role: 'partecipo' }];
      if (p?.status === 'da-riconfermare') return [{ activity, role: 'da-riconfermare' }];
      return [];
    })
    .sort((a, b) => a.activity.slot.start.localeCompare(b.activity.slot.start));
}

// --- Dati dimostrativi ----------------------------------------------------------------------------

/**
 * Attività già presenti nel quartiere DEMO: create con lo stesso motore (anteprima, pubblicazione, adesioni)
 * a partire da `now`, così gli orari sono sempre futuri.
 */
export function buildSeedActivities(personas: Persona[] = PERSONAS, now: Date = new Date()): ActivityWorld {
  let world: ActivityWorld = { personas, activities: [], reports: [] };
  for (const seed of SEED_ACTIVITIES) {
    const preview = previewActivity(world, { ...seed, recurring: true }, now).result;
    if (!preview.ok) continue;
    const published = publishActivity(world, { ...preview.activity, id: seed.id }, now);
    if (published.result !== 'OK') continue;
    world = { ...world, activities: published.activities };
    for (const pid of seed.participantIds) {
      const joined = joinActivity(world, seed.id, pid, now);
      if (joined.result === 'OK') world = { ...world, activities: joined.activities };
    }
  }
  return world;
}
