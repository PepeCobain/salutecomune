import Dexie, { type Table } from 'dexie';
import type { AgentEvent, CommunityActivity, Persona, Report } from '../types/contracts';

export interface PrefRecord {
  key: string;
  value: string;
}

/**
 * Persistenza locale nel browser (IndexedDB). Nessun dato lascia il dispositivo.
 * Nome nuovo per il percorso "Activity First": i dati della versione precedente ('filo-demo') non vengono letti.
 */
/** Nome del database nel browser: citato anche in Come funziona e Il progetto (src/data/transparency.ts). */
export const DB_NAME = 'salutecomune-demo-v2';

class SaluteComuneDb extends Dexie {
  personas!: Table<Persona, string>;
  activities!: Table<CommunityActivity, string>;
  reports!: Table<Report, string>;
  events!: Table<AgentEvent, string>;
  prefs!: Table<PrefRecord, string>;

  constructor() {
    super(DB_NAME);
    this.version(1).stores({
      personas: 'id',
      activities: 'id, status',
      reports: 'id',
      events: 'id, timestamp',
      prefs: 'key',
    });
  }
}

export const db = new SaluteComuneDb();
