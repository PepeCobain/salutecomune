import { z } from 'zod';

/** Fascia settimanale di disponibilità (0 = domenica … 6 = sabato), ore intere. */
export const WeeklyWindowSchema = z
  .object({
    weekday: z.number().int().min(0).max(6),
    startHour: z.number().int().min(0).max(23),
    endHour: z.number().int().min(1).max(24),
  })
  .refine((w) => w.endHour > w.startHour, { message: 'endHour must be after startHour' });

export const ModeSchema = z.enum(['presenza', 'online', 'entrambi']);

export const PersonaSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  age: z.number().int().min(14).max(110),
  description: z.string(),
  offers: z.array(z.string()),
  seeks: z.array(z.string()),
  interests: z.array(z.string()),
  availability: z.array(WeeklyWindowSchema).min(1),
  preferredMode: ModeSchema,
  neighborhood: z.string(),
  selectable: z.boolean(),
});

export const SlotSchema = z
  .object({
    start: z.iso.datetime({ offset: true }),
    end: z.iso.datetime({ offset: true }),
    timezone: z.literal('Europe/Rome'),
  })
  .refine((s) => Date.parse(s.end) > Date.parse(s.start), { message: 'slot end must be after start' });

export const ProposalStatusSchema = z.enum(['proposta', 'confermata', 'annullata', 'rifiutata']);

export const ProposalSchema = z.object({
  id: z.string().min(1),
  participantIds: z.tuple([z.string().min(1), z.string().min(1)]),
  activityId: z.string().min(1),
  placeId: z.string().min(1),
  slot: SlotSchema,
  reciprocalReasons: z.array(z.string()).min(2),
  alternatives: z.array(SlotSchema),
  status: ProposalStatusSchema,
  createdAt: z.string(),
  confirmedAt: z.string().optional(),
  replacesProposalId: z.string().optional(),
});

export const AgentModuleSchema = z.enum([
  'Orchestrator',
  'Reciprocity',
  'Community',
  'Scheduling',
  'Knowledge',
  'Guardian',
]);

export const AgentEventSchema = z.object({
  id: z.string(),
  runId: z.string(),
  module: AgentModuleSchema,
  /** 'regole' = motore deterministico; 'ai-cloud' = suggerimento del provider AI, mostrato solo come proposta da confermare. */
  mode: z.literal(['regole', 'ai-cloud']),
  action: z.string(),
  resultCode: z.string(),
  timestamp: z.string(),
});

export type WeeklyWindow = z.infer<typeof WeeklyWindowSchema>;
export type Mode = z.infer<typeof ModeSchema>;
export type Persona = z.infer<typeof PersonaSchema>;
export type Slot = z.infer<typeof SlotSchema>;
export type ProposalStatus = z.infer<typeof ProposalStatusSchema>;
export type Proposal = z.infer<typeof ProposalSchema>;
export type AgentModule = z.infer<typeof AgentModuleSchema>;
export type AgentEvent = z.infer<typeof AgentEventSchema>;

export interface Skill {
  id: string;
  label: string;
}

export interface ActivityCatalogItem {
  id: string;
  title: string;
  description: string;
  skillIds: string[];
}

export interface DemoPlace {
  id: string;
  name: string;
  modality: 'presenza' | 'online';
  neighborhood: string;
  accessibility: string;
  /** Spazio comunitario o pubblico verificato (DEMO): solo questi ospitano attività di gruppo. */
  communitySpace?: boolean;
  /** Accesso senza gradini né barriere: le attività di gruppo si propongono solo in spazi con questo requisito. */
  stepFree?: boolean;
  capacity?: number;
  openingHours?: WeeklyWindow[];
  /** Interessi per cui lo spazio è adatto (es. attrezzi, cucina, orto). */
  suitableFor?: string[];
}

/** Interesse del catalogo, con le radici di parola riconosciute dall'interpretazione a regole. */
export interface Interest {
  id: string;
  label: string;
  stems: string[];
  /** Competenze del catalogo collegate all'interesse. */
  skillIds: string[];
}

// --- Community Activity Engine: attività proposte dai cittadini -------------------------------

export const ParticipationStatusSchema = z.enum(['partecipo', 'da-riconfermare', 'non-posso']);
export const StructuredMessageSchema = z.enum(['porto-materiale', 'chiedo-informazioni', 'altro-orario']);

export const ParticipationSchema = z.object({
  personaId: z.string().min(1),
  status: ParticipationStatusSchema,
  messages: z.array(StructuredMessageSchema),
  updatedAt: z.string(),
});

export const CommunityActivitySchema = z.object({
  id: z.string().min(1),
  organizerId: z.string().min(1),
  title: z.string().trim().min(3).max(80),
  description: z.string().trim().min(10).max(300),
  interestIds: z.array(z.string().min(1)).min(1).max(5),
  skillIds: z.array(z.string()),
  placeId: z.string().min(1),
  slot: SlotSchema,
  alternatives: z.array(SlotSchema),
  /** Numero massimo di persone, organizzatore compreso. */
  capacity: z.number().int().min(2).max(20),
  recurring: z.boolean(),
  participants: z.array(ParticipationSchema),
  status: z.enum(['aperta', 'annullata']),
  createdAt: z.string(),
  rescheduledFrom: SlotSchema.optional(),
});

export const ReportReasonSchema = z.enum(['comportamento', 'denaro', 'contenuto', 'altro']);

export const ReportSchema = z.object({
  id: z.string().min(1),
  activityId: z.string().min(1),
  organizerId: z.string().min(1),
  reporterId: z.string().min(1),
  reason: ReportReasonSchema,
  hideOrganizer: z.boolean(),
  status: z.literal('in-attesa-moderazione'),
  createdAt: z.string(),
});

export type ParticipationStatus = z.infer<typeof ParticipationStatusSchema>;
export type StructuredMessage = z.infer<typeof StructuredMessageSchema>;
export type Participation = z.infer<typeof ParticipationSchema>;
export type CommunityActivity = z.infer<typeof CommunityActivitySchema>;
export type ReportReason = z.infer<typeof ReportReasonSchema>;
export type Report = z.infer<typeof ReportSchema>;

export interface SourceRecord {
  id: string;
  title: string;
  authority: string;
  url: string;
  /** Data in cui il link è stato raggiunto con esito positivo (non verifica di contenuto). */
  linkCheckedAt: string;
}

export interface ApprovedContent {
  id: string;
  title: string;
  points: string[];
  sourceId: string;
  keywords: string[];
}

/** Voce di agenda: vista derivata da una proposta confermata. */
export interface AgendaEntry {
  proposalId: string;
  confirmedAt: string;
  state: 'confermata';
}
