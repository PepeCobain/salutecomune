import { create } from 'zustand';
import {
  buildSeedActivities,
  cancelActivity,
  joinActivity,
  leaveActivity,
  previewActivity,
  publishActivity,
  reconfirmParticipation,
  reportActivity,
  rescheduleActivity,
  toggleStructuredMessage,
  type ActivityDraftInput,
  type ActivityPreview,
  type ActivityStep,
  type ActivityWorld,
  type PublishCode,
} from '../agents/activities';
import type { JoinCode } from '../agents/guardian';
import { askQuestion, newId, type AskResult } from '../agents/orchestrator';
import { PERSONAS } from '../data/demo';
import { db } from '../services/db';
import type { AgentEvent, CommunityActivity, Persona, Report, ReportReason, StructuredMessage } from '../types/contracts';

interface DemoState {
  ready: boolean;
  personas: Persona[];
  activities: CommunityActivity[];
  reports: Report[];
  events: AgentEvent[];
  currentPersonaId: string | null;
  init: () => Promise<void>;
  selectPersona: (id: string | null) => Promise<void>;
  toggleSkill: (kind: 'offers' | 'seeks', skillId: string) => Promise<void>;
  toggleInterest: (interestId: string) => Promise<void>;
  /** Solo anteprima: nulla viene pubblicato. */
  preview: (input: Omit<ActivityDraftInput, 'organizerId'>) => Promise<ActivityPreview>;
  publish: (activity: CommunityActivity) => Promise<PublishCode>;
  join: (activityId: string) => Promise<JoinCode | 'NOT_FOUND'>;
  leave: (activityId: string) => Promise<boolean>;
  reconfirm: (activityId: string) => Promise<'OK' | 'OVERLAP' | 'NOT_FOUND'>;
  toggleMessage: (activityId: string, message: StructuredMessage) => Promise<boolean>;
  reschedule: (activityId: string) => Promise<boolean>;
  cancel: (activityId: string) => Promise<boolean>;
  report: (activityId: string, reason: ReportReason, hideOrganizer: boolean) => Promise<boolean>;
  ask: (text: string) => Promise<AskResult>;
  /** Registra che il provider AI ha davvero risposto (solo il numero di suggerimenti validi, mai i testi). */
  logAiSuggestion: (validCount: number) => Promise<void>;
  resetDemo: () => Promise<void>;
  /** Sostituisce i dati della demo con una copia già validata (dal cloud). Il profilo scelto resta. */
  restoreSnapshot: (snapshot: { personas: Persona[]; activities: CommunityActivity[]; reports: Report[]; events: AgentEvent[] }) => Promise<void>;
  /** Riporta i dati della demo all'inizio senza toccare le preferenze (dimensione del testo). Usato all'uscita dall'account. */
  resetData: () => Promise<void>;
}

/** Attività già presenti nel quartiere DEMO, create con lo stesso motore a partire da oggi. */
function seedWorld(): { activities: CommunityActivity[]; events: AgentEvent[] } {
  const world = buildSeedActivities(PERSONAS, new Date());
  return { activities: world.activities, events: [] };
}

export const useDemo = create<DemoState>((set, get) => {
  const world = (): ActivityWorld => ({ personas: get().personas, activities: get().activities, reports: get().reports });
  const me = () => get().currentPersonaId ?? '';

  /** Salva il risultato di un passaggio del motore e aggiorna lo stato. */
  async function commit<T>(step: ActivityStep<T>): Promise<T> {
    await db.transaction('rw', db.activities, db.reports, db.events, async () => {
      await db.activities.bulkPut(step.activities);
      await db.reports.bulkPut(step.reports);
      if (step.events.length) await db.events.bulkPut(step.events);
    });
    set((s) => ({ activities: step.activities, reports: step.reports, events: [...s.events, ...step.events] }));
    return step.result;
  }

  async function logOnly(events: AgentEvent[]): Promise<void> {
    if (events.length) await db.events.bulkPut(events);
    set((s) => ({ events: [...s.events, ...events] }));
  }

  return {
    ready: false,
    personas: PERSONAS,
    activities: [],
    reports: [],
    events: [],
    currentPersonaId: null,

    init: async () => {
      if (get().ready) return;
      let personas = await db.personas.toArray();
      if (personas.length === 0) {
        await db.personas.bulkPut(PERSONAS);
        personas = PERSONAS;
      }
      let activities = await db.activities.toArray();
      const seeded = await db.prefs.get('seeded');
      if (!seeded) {
        activities = seedWorld().activities;
        await db.activities.bulkPut(activities);
        await db.prefs.put({ key: 'seeded', value: new Date().toISOString() });
      }
      const [reports, events, current] = await Promise.all([
        db.reports.toArray(),
        db.events.orderBy('timestamp').toArray(),
        db.prefs.get('currentPersonaId'),
        // La vecchia vista "Semplice" non esiste più: rimuove l'eventuale preferenza salvata.
        db.prefs.delete('largeText'),
      ]);
      set({ ready: true, personas, activities, reports, events, currentPersonaId: current?.value || null });
    },

    selectPersona: async (id) => {
      await db.prefs.put({ key: 'currentPersonaId', value: id ?? '' });
      set({ currentPersonaId: id });
    },

    toggleSkill: async (kind, skillId) => {
      const persona = get().personas.find((p) => p.id === me());
      if (!persona) return;
      const list = persona[kind];
      const updated: Persona = { ...persona, [kind]: list.includes(skillId) ? list.filter((s) => s !== skillId) : [...list, skillId] };
      await db.personas.put(updated);
      set((s) => ({ personas: s.personas.map((p) => (p.id === updated.id ? updated : p)) }));
    },

    toggleInterest: async (interestId) => {
      const persona = get().personas.find((p) => p.id === me());
      if (!persona) return;
      const list = persona.interests;
      const updated: Persona = {
        ...persona,
        interests: list.includes(interestId) ? list.filter((i) => i !== interestId) : [...list, interestId],
      };
      await db.personas.put(updated);
      set((s) => ({ personas: s.personas.map((p) => (p.id === updated.id ? updated : p)) }));
    },

    preview: async (input) => {
      const step = previewActivity(world(), { ...input, organizerId: me() }, new Date());
      await logOnly(step.events);
      return step.result;
    },

    publish: async (activity) => commit(publishActivity(world(), activity, new Date())),
    join: async (id) => commit(joinActivity(world(), id, me(), new Date())),
    leave: async (id) => commit(leaveActivity(world(), id, me(), new Date())),
    reconfirm: async (id) => commit(reconfirmParticipation(world(), id, me(), new Date())),
    toggleMessage: async (id, message) => commit(toggleStructuredMessage(world(), id, me(), message, new Date())),
    reschedule: async (id) => commit(rescheduleActivity(world(), id, me(), new Date())),
    cancel: async (id) => commit(cancelActivity(world(), id, me(), new Date())),
    report: async (id, reason, hide) => commit(reportActivity(world(), id, me(), reason, hide, new Date())),

    ask: async (text) => {
      const step = askQuestion(text);
      await logOnly(step.events);
      return step.result;
    },

    logAiSuggestion: async (validCount) => {
      const now = new Date().toISOString();
      await logOnly([
        {
          id: newId('evt'),
          runId: newId('run'),
          module: 'Community',
          mode: 'ai-cloud',
          action: 'suggerimento AI degli interessi, da confermare',
          resultCode: `${validCount}_SUGGERIMENTI_AI`,
          timestamp: now,
        },
      ]);
    },

    resetDemo: async () => {
      const seed = seedWorld();
      await db.transaction('rw', [db.personas, db.activities, db.reports, db.events, db.prefs], async () => {
        await Promise.all([db.personas.clear(), db.activities.clear(), db.reports.clear(), db.events.clear(), db.prefs.clear()]);
        await db.personas.bulkPut(PERSONAS);
        await db.activities.bulkPut(seed.activities);
        await db.prefs.put({ key: 'seeded', value: new Date().toISOString() });
      });
      set({ personas: PERSONAS, activities: seed.activities, reports: [], events: [], currentPersonaId: null });
    },

    restoreSnapshot: async ({ personas, activities, reports, events }) => {
      await db.transaction('rw', [db.personas, db.activities, db.reports, db.events, db.prefs], async () => {
        await Promise.all([db.personas.clear(), db.activities.clear(), db.reports.clear(), db.events.clear()]);
        await db.personas.bulkPut(personas);
        await db.activities.bulkPut(activities);
        await db.reports.bulkPut(reports);
        await db.events.bulkPut(events);
        await db.prefs.put({ key: 'seeded', value: new Date().toISOString() });
      });
      const current = get().currentPersonaId;
      set({
        ready: true,
        personas,
        activities,
        reports,
        events,
        currentPersonaId: current && personas.some((p) => p.id === current) ? current : null,
      });
    },

    resetData: async () => {
      await get().restoreSnapshot({ personas: PERSONAS, activities: seedWorld().activities, reports: [], events: [] });
      set({ currentPersonaId: null });
    },
  };
});
