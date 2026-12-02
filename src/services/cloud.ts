/**
 * Salvataggio facoltativo della demo nel cloud: Clerk per l'accesso, Supabase per i dati.
 *
 * Cosa va nel cloud: una sola riga per account nella tabella `demo_states`, con l'ID pseudonimo
 * dell'account Clerk (`sub`) e lo stato della demo (profili sintetici, attività, adesioni,
 * segnalazioni, registro delle operazioni). Mai email, nome dell'account o altri dati di Clerk.
 * La Row Level Security di Supabase (supabase/migrations/001_demo_states.sql) permette a ogni
 * account di leggere, scrivere e cancellare solo la propria riga.
 *
 * Se le variabili d'ambiente non ci sono, il cloud è spento e la demo resta solo nel browser.
 * Le tre variabili sono chiavi pubbliche per design (publishable key di Clerk e di Supabase):
 * la protezione dei dati è la RLS, non la segretezza della chiave.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { AgentEventSchema, CommunityActivitySchema, PersonaSchema, ReportSchema } from '../types/contracts';

const env = import.meta.env;
export const CLERK_PUBLISHABLE_KEY: string | undefined = env.VITE_CLERK_PUBLISHABLE_KEY || undefined;
const SUPABASE_URL: string | undefined = env.VITE_SUPABASE_URL || undefined;
const SUPABASE_KEY: string | undefined = env.VITE_SUPABASE_PUBLISHABLE_KEY || undefined;

export const CLOUD_TABLE = 'demo_states';
/** Accesso con Clerk configurato. */
export const authEnabled = Boolean(CLERK_PUBLISHABLE_KEY);
/** Accesso e database configurati: il salvataggio nel cloud è possibile. */
export const cloudEnabled = Boolean(CLERK_PUBLISHABLE_KEY && SUPABASE_URL && SUPABASE_KEY);

/** Limiti allineati al vincolo di dimensione della tabella. */
export const SNAPSHOT_LIMITS = { personas: 50, activities: 200, reports: 200, events: 500 } as const;

export const SnapshotSchema = z.object({
  version: z.literal(1),
  personas: z.array(PersonaSchema).max(SNAPSHOT_LIMITS.personas),
  activities: z.array(CommunityActivitySchema).max(SNAPSHOT_LIMITS.activities),
  reports: z.array(ReportSchema).max(SNAPSHOT_LIMITS.reports),
  events: z.array(AgentEventSchema).max(SNAPSHOT_LIMITS.events),
});
export type Snapshot = z.infer<typeof SnapshotSchema>;

export type TokenGetter = () => Promise<string | null>;
export type CloudClient = SupabaseClient;

/**
 * Client Supabase che usa il token di sessione di Clerk (integrazione "third-party auth").
 * La libreria si scarica solo qui, cioè dopo l'accesso: chi usa la demo senza account non la carica.
 */
export async function createCloudClient(getToken: TokenGetter): Promise<SupabaseClient | null> {
  if (!cloudEnabled || !SUPABASE_URL || !SUPABASE_KEY) return null;
  const { createClient } = await import('@supabase/supabase-js');
  return createClient(SUPABASE_URL, SUPABASE_KEY, { accessToken: getToken });
}

export type LoadResult = { kind: 'vuoto' } | { kind: 'ok'; snapshot: Snapshot } | { kind: 'non-valido' };

/** Legge la riga dell'account. La RLS restituisce solo quella: nessun filtro lato client fa da protezione. */
export async function loadSnapshot(client: SupabaseClient): Promise<LoadResult> {
  const { data, error } = await client.from(CLOUD_TABLE).select('state').maybeSingle();
  if (error) throw new Error('CLOUD_LOAD');
  if (!data) return { kind: 'vuoto' };
  const parsed = SnapshotSchema.safeParse((data as { state: unknown }).state);
  return parsed.success ? { kind: 'ok', snapshot: parsed.data } : { kind: 'non-valido' };
}

export async function saveSnapshot(client: SupabaseClient, userId: string, snapshot: Snapshot): Promise<void> {
  const checked = SnapshotSchema.parse(snapshot);
  const { error } = await client
    .from(CLOUD_TABLE)
    .upsert({ user_id: userId, state: checked, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw new Error('CLOUD_SAVE');
}

export async function deleteSnapshot(client: SupabaseClient, userId: string): Promise<void> {
  const { error } = await client.from(CLOUD_TABLE).delete().eq('user_id', userId);
  if (error) throw new Error('CLOUD_DELETE');
}

/**
 * A quale account appartiene la demo salvata in questo browser (localStorage, chiave `salutecomune-account`).
 * Serve a non mescolare account diversi sullo stesso browser: uscendo dall'account la demo locale riparte da capo,
 * e la demo di un altro account non viene mai caricata nella tua copia. Contiene solo l'ID pseudonimo di Clerk,
 * che il browser ha già nella sessione di Clerk. Senza accesso la chiave non esiste.
 */
export const LOCAL_OWNER_KEY = 'salutecomune-account';

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function readLocalOwner(): string | null {
  try {
    return storage()?.getItem(LOCAL_OWNER_KEY) ?? null;
  } catch {
    return null;
  }
}

export function writeLocalOwner(userId: string): void {
  try {
    storage()?.setItem(LOCAL_OWNER_KEY, userId);
  } catch {
    // Senza localStorage la demo resta legata all'account solo per questa sessione.
  }
}

export function clearLocalOwner(): void {
  try {
    storage()?.removeItem(LOCAL_OWNER_KEY);
  } catch {
    // Niente da cancellare.
  }
}

/** La demo nel browser è di un altro account? Allora va azzerata prima di qualunque salvataggio o lettura. */
export function belongsToAnotherAccount(localOwner: string | null, userId: string): boolean {
  return localOwner !== null && localOwner !== userId;
}

/** Riduce lo stato ai limiti: il registro tiene solo gli eventi più recenti. */
export function toSnapshot(state: {
  personas: Snapshot['personas'];
  activities: Snapshot['activities'];
  reports: Snapshot['reports'];
  events: Snapshot['events'];
}): Snapshot {
  return {
    version: 1,
    personas: state.personas.slice(0, SNAPSHOT_LIMITS.personas),
    activities: state.activities.slice(-SNAPSHOT_LIMITS.activities),
    reports: state.reports.slice(-SNAPSHOT_LIMITS.reports),
    events: state.events.slice(-SNAPSHOT_LIMITS.events),
  };
}
