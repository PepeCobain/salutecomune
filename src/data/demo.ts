import type {
  ActivityCatalogItem,
  ApprovedContent,
  DemoPlace,
  Interest,
  Persona,
  Skill,
  SourceRecord,
  WeeklyWindow,
} from '../types/contracts.js';

/** Tutte le persone, i luoghi e le attività sono sintetici (DEMO). */

export const SKILLS: Skill[] = [
  { id: 'cucina', label: 'Cucina di casa' },
  { id: 'maglia', label: 'Maglia e cucito' },
  { id: 'smartphone', label: 'Uso dello smartphone' },
  { id: 'videochiamate', label: 'Videochiamate con la famiglia' },
  { id: 'computer', label: 'Computer e posta elettronica' },
  { id: 'orto', label: 'Orto e piante' },
  { id: 'inglese', label: 'Conversazione in inglese' },
  { id: 'bricolage', label: 'Piccole riparazioni' },
  { id: 'storia-quartiere', label: 'Storia del quartiere' },
  { id: 'lettura', label: 'Lettura ad alta voce' },
  { id: 'riparazione-bici', label: 'Riparare biciclette' },
];

/**
 * Catalogo degli interessi. L'interpretazione dei testi è a regole: una parola del testo
 * corrisponde a un interesse se inizia con una delle sue radici. Non è un modello AI.
 */
export const INTERESTS: Interest[] = [
  { id: 'riparazione', label: 'Riparazione', stems: ['ripar', 'aggiust', 'sistemar', 'sistemiam', 'recuper', 'restaur', 'meccanic'], skillIds: ['riparazione-bici', 'bricolage'] },
  { id: 'ciclismo', label: 'Ciclismo', stems: ['bici', 'ciclis', 'ciclof', 'pedal', 'corridor'], skillIds: ['riparazione-bici'] },
  { id: 'manualita', label: 'Manualità', stems: ['manual', 'meccanic', 'attrezz', 'costru', 'falegnam', 'bricolage'], skillIds: ['bricolage', 'riparazione-bici', 'maglia'] },
  { id: 'poesia', label: 'Poesia e scrittura', stems: ['poesi', 'poet', 'scriv', 'scrittur'], skillIds: ['lettura'] },
  { id: 'lettura', label: 'Lettura', stems: ['lettur', 'leggiam', 'leggere', 'libr', 'bibliotec'], skillIds: ['lettura'] },
  { id: 'cucina', label: 'Cucina e tradizioni', stems: ['cucin', 'ricett', 'pasta', 'dolc', 'tradizion', 'forno'], skillIds: ['cucina'] },
  { id: 'orto', label: 'Orto e giardinaggio', stems: ['orto', 'orti', 'giardin', 'piant', 'fiori', 'aiuol'], skillIds: ['orto'] },
  { id: 'cultura', label: 'Cultura e storia del quartiere', stems: ['stori', 'muse', 'cultur', 'memori', 'ricord', 'raccont'], skillIds: ['storia-quartiere'] },
  { id: 'tecnologia', label: 'Tecnologia', stems: ['smartphone', 'telefon', 'computer', 'digital', 'videochiam', 'internet'], skillIds: ['smartphone', 'computer', 'videochiamate'] },
  { id: 'movimento', label: 'Camminare e movimento', stems: ['cammin', 'passegg', 'ginnast', 'ball', 'moviment', 'muov', 'corridor'], skillIds: [] },
  { id: 'lingue', label: 'Lingue', stems: ['ingles', 'lingu', 'convers'], skillIds: ['inglese'] },
];

export function interestLabel(id: string): string {
  return INTERESTS.find((i) => i.id === id)?.label ?? id;
}

const W = (weekday: number, startHour: number, endHour: number): WeeklyWindow => ({ weekday, startHour, endHour });

export function skillLabel(id: string): string {
  return SKILLS.find((s) => s.id === id)?.label ?? id;
}

export const PERSONAS: Persona[] = [
  {
    id: 'anna',
    name: 'Anna',
    age: 76,
    description: 'Ex cuoca di trattoria, le piace cucinare per tanti e vorrebbe imparare a fare videochiamate.',
    offers: ['cucina', 'maglia'],
    seeks: ['smartphone', 'videochiamate'],
    interests: ['cucina', 'cultura'],
    availability: [
      { weekday: 2, startHour: 9, endHour: 12 },
      { weekday: 4, startHour: 15, endHour: 18 },
      { weekday: 6, startHour: 10, endHour: 12 },
    ],
    preferredMode: 'presenza',
    neighborhood: 'Quartiere Fiume (DEMO)',
    selectable: true,
  },
  {
    id: 'luca',
    name: 'Luca',
    age: 24,
    description: 'Studente fuori sede, sa usare bene la tecnologia, vuole imparare a cucinare.',
    offers: ['smartphone', 'videochiamate', 'computer'],
    seeks: ['cucina'],
    interests: ['tecnologia', 'cucina'],
    availability: [
      { weekday: 2, startHour: 10, endHour: 13 },
      { weekday: 4, startHour: 16, endHour: 19 },
      { weekday: 5, startHour: 17, endHour: 20 },
    ],
    preferredMode: 'entrambi',
    neighborhood: 'Quartiere Fiume (DEMO)',
    selectable: true,
  },
  {
    id: 'elena',
    name: 'Elena',
    age: 45,
    description: 'Infermiera a turni, cura un orto condiviso, vorrebbe ripassare l’inglese.',
    offers: ['orto', 'lettura'],
    seeks: ['inglese', 'bricolage'],
    interests: ['orto', 'lettura', 'poesia'],
    availability: [
      { weekday: 1, startHour: 17, endHour: 20 },
      { weekday: 3, startHour: 9, endHour: 12 },
      { weekday: 6, startHour: 9, endHour: 12 },
    ],
    preferredMode: 'entrambi',
    neighborhood: 'Quartiere Fiume (DEMO)',
    selectable: true,
  },
  {
    id: 'marco',
    name: 'Marco',
    age: 68,
    description: 'Ex elettricista in pensione, aggiusta di tutto, vuole usare il computer.',
    offers: ['bricolage', 'storia-quartiere'],
    seeks: ['computer', 'orto'],
    interests: ['cultura', 'riparazione', 'manualita'],
    availability: [
      { weekday: 3, startHour: 9, endHour: 12 },
      { weekday: 5, startHour: 17, endHour: 19 },
    ],
    preferredMode: 'presenza',
    neighborhood: 'Quartiere Fiume (DEMO)',
    selectable: false,
  },
  {
    id: 'giulia',
    name: 'Giulia',
    age: 31,
    description: 'Insegnante di lingue, appena trasferita, vuole conoscere il quartiere.',
    offers: ['inglese'],
    seeks: ['orto', 'storia-quartiere'],
    interests: ['lingue', 'cultura', 'poesia'],
    availability: [
      { weekday: 1, startHour: 18, endHour: 21 },
      { weekday: 6, startHour: 9, endHour: 13 },
    ],
    preferredMode: 'entrambi',
    neighborhood: 'Quartiere Fiume (DEMO)',
    selectable: false,
  },
  {
    id: 'giovanni',
    name: 'Giovanni',
    age: 85,
    description: 'Ex ciclista, ha ancora la sua vecchia bici da corsa e vuole rimetterla in strada insieme ad altri.',
    offers: ['riparazione-bici', 'storia-quartiere'],
    seeks: ['smartphone'],
    interests: ['ciclismo', 'riparazione', 'cultura'],
    availability: [W(2, 9, 12), W(4, 15, 18), W(6, 9, 12)],
    preferredMode: 'presenza',
    neighborhood: 'Quartiere Fiume (DEMO)',
    selectable: true,
  },
  {
    id: 'sara',
    name: 'Sara',
    age: 22,
    description: 'Studentessa di ingegneria, va ovunque in bici e vorrebbe imparare a ripararla da sola.',
    offers: ['smartphone', 'videochiamate'],
    seeks: ['riparazione-bici'],
    interests: ['ciclismo', 'tecnologia', 'movimento'],
    availability: [W(2, 10, 13), W(6, 9, 12)],
    preferredMode: 'entrambi',
    neighborhood: 'Quartiere Fiume (DEMO)',
    selectable: true,
  },
  {
    id: 'paolo',
    name: 'Paolo',
    age: 45,
    description: 'Meccanico, nel tempo libero aggiusta biciclette per amici e vicini.',
    offers: ['riparazione-bici', 'bricolage'],
    seeks: ['inglese'],
    interests: ['manualita', 'riparazione', 'ciclismo'],
    availability: [W(4, 18, 20), W(6, 9, 13)],
    preferredMode: 'presenza',
    neighborhood: 'Quartiere Fiume (DEMO)',
    selectable: true,
  },
  {
    id: 'davide',
    name: 'Davide',
    age: 21,
    description: 'Studente fuori sede, usa la bici per andare all’università e vuole imparare a cucinare.',
    offers: ['computer'],
    seeks: ['cucina'],
    interests: ['ciclismo', 'movimento', 'cucina'],
    availability: [W(4, 16, 19), W(6, 9, 12)],
    preferredMode: 'entrambi',
    neighborhood: 'Quartiere Fiume (DEMO)',
    selectable: false,
  },
];

export const ACTIVITIES: ActivityCatalogItem[] = [
  {
    id: 'act-cucina-digitale',
    title: 'Ricette di casa e videochiamate',
    description: 'Si prepara insieme una ricetta semplice; poi si imposta il telefono per videochiamare la famiglia.',
    skillIds: ['cucina', 'smartphone', 'videochiamate', 'computer'],
  },
  {
    id: 'act-orto-inglese',
    title: 'Orto condiviso in inglese',
    description: 'Lavoro leggero nell’orto di quartiere, parlando in inglese.',
    skillIds: ['orto', 'inglese'],
  },
  {
    id: 'act-riparazioni-computer',
    title: 'Piccole riparazioni e primi passi al computer',
    description: 'Si sistema un oggetto di casa e si crea insieme un indirizzo di posta elettronica di prova.',
    skillIds: ['bricolage', 'computer', 'orto'],
  },
  {
    id: 'act-scambio-generico',
    title: 'Scambio di competenze',
    description: 'Un’ora a testa: ciascuno insegna qualcosa che sa fare.',
    skillIds: [],
  },
];

export const PLACES: DemoPlace[] = [
  {
    id: 'place-biblioteca',
    name: 'Biblioteca di quartiere (DEMO)',
    modality: 'presenza',
    neighborhood: 'Quartiere Fiume (DEMO)',
    accessibility: 'Piano terra, accesso senza gradini',
    communitySpace: true,
    stepFree: true,
    capacity: 20,
    openingHours: [2, 3, 4, 5, 6].map((d) => W(d, 9, 19)),
    suitableFor: ['lettura', 'poesia', 'cultura', 'tecnologia', 'lingue'],
  },
  {
    id: 'place-centro-civico',
    name: 'Centro civico Via dei Tigli (DEMO)',
    modality: 'presenza',
    neighborhood: 'Quartiere Fiume (DEMO)',
    accessibility: 'Ascensore, bagno accessibile, cucina comune',
    communitySpace: true,
    stepFree: true,
    capacity: 30,
    openingHours: [1, 2, 3, 4, 5, 6].map((d) => W(d, 9, 20)),
    suitableFor: ['cucina', 'cultura', 'tecnologia', 'lingue', 'movimento', 'poesia'],
  },
  {
    id: 'place-online',
    name: 'Videochiamata guidata (DEMO)',
    modality: 'online',
    neighborhood: 'Online',
    accessibility: 'Da casa, con istruzioni passo passo',
  },
  {
    id: 'place-ciclofficina',
    name: 'Ciclofficina di quartiere (DEMO)',
    modality: 'presenza',
    neighborhood: 'Quartiere Fiume (DEMO)',
    accessibility: 'Ingresso dal cortile senza gradini, attrezzi condivisi',
    communitySpace: true,
    stepFree: true,
    capacity: 10,
    openingHours: [W(2, 9, 18), W(4, 9, 18), W(6, 9, 18)],
    suitableFor: ['riparazione', 'ciclismo', 'manualita'],
  },
  {
    id: 'place-orto',
    name: 'Orto condiviso (DEMO)',
    modality: 'presenza',
    neighborhood: 'Quartiere Fiume (DEMO)',
    accessibility: 'Vialetti in piano e panchine',
    communitySpace: true,
    stepFree: true,
    capacity: 15,
    openingHours: [0, 1, 2, 3, 4, 5, 6].map((d) => W(d, 8, 17)),
    suitableFor: ['orto', 'movimento'],
  },
];

/**
 * Attività già proposte da altre persone del quartiere dimostrativo.
 * Spazio e orario vengono calcolati dal motore all'avvio della demo.
 */
export const SEED_ACTIVITIES: {
  id: string;
  organizerId: string;
  title: string;
  description: string;
  capacity: number;
  participantIds: string[];
}[] = [
  {
    id: 'att-poesia',
    organizerId: 'giulia',
    title: 'Laboratorio di poesia',
    description: 'Leggiamo ad alta voce poesie che ci piacciono e proviamo a scriverne di nuove, senza giudizi.',
    capacity: 10,
    participantIds: ['elena'],
  },
  {
    id: 'att-cucina',
    organizerId: 'anna',
    title: 'Cucina e tradizioni: la pasta fatta in casa',
    description: 'Prepariamo insieme la pasta come si faceva una volta e ci scambiamo le ricette di famiglia.',
    capacity: 8,
    participantIds: ['luca'],
  },
  {
    id: 'att-orto',
    organizerId: 'elena',
    title: 'Orto di quartiere: semina d’inverno',
    description: 'Prepariamo le aiuole e seminiamo le piante d’inverno nell’orto condiviso. Lavori leggeri.',
    capacity: 12,
    participantIds: [],
  },
  {
    id: 'att-storia',
    organizerId: 'marco',
    title: 'La storia del quartiere, passo dopo passo',
    description: 'Una passeggiata breve: Marco racconta com’era il quartiere e chi vuole aggiunge i suoi ricordi.',
    capacity: 15,
    participantIds: ['giulia'],
  },
];

export const SOURCES: SourceRecord[] = [
  {
    id: 'src-112',
    title: 'Numero unico di emergenza europeo 112',
    authority: 'Commissione europea',
    url: 'https://digital-strategy.ec.europa.eu/it/policies/112',
    linkCheckedAt: '2026-12-02',
  },
  {
    id: 'src-fse',
    title: 'Fascicolo Sanitario Elettronico',
    authority: 'Portale nazionale FSE',
    url: 'https://www.fascicolosanitario.gov.it',
    linkCheckedAt: '2026-12-02',
  },
  {
    id: 'src-casa-comunita',
    title: 'Case della Comunità (CdC)',
    authority: 'AGENAS — Agenzia nazionale per i servizi sanitari regionali',
    url: 'https://www.agenas.gov.it/pnrr/missione-6-salute/case-della-comunit%C3%A0-cdc',
    linkCheckedAt: '2026-12-02',
  },
  {
    id: 'src-attivita-fisica',
    title: 'Attività fisica — EpiCentro',
    authority: 'Istituto Superiore di Sanità',
    url: 'https://www.epicentro.iss.it/attivita_fisica/',
    linkCheckedAt: '2026-12-02',
  },
  {
    id: 'src-passi-argento',
    title: 'PASSI d’Argento — sorveglianza sulla popolazione con 65 anni e più',
    authority: 'Istituto Superiore di Sanità',
    url: 'https://www.epicentro.iss.it/passi-argento/',
    linkCheckedAt: '2026-12-02',
  },
];

export const APPROVED_CONTENT: ApprovedContent[] = [
  {
    id: 'kn-emergenza',
    title: 'In caso di emergenza',
    points: [
      'Per un’emergenza chiama il 112, il numero unico di emergenza europeo.',
      'La chiamata è gratuita e attiva i soccorsi adeguati.',
      'SaluteComune non valuta l’urgenza e non sostituisce i soccorsi.',
    ],
    sourceId: 'src-112',
    keywords: ['emergenza', '112', 'soccorso', 'ambulanza', 'aiuto urgente'],
  },
  {
    id: 'kn-fse',
    title: 'Fascicolo Sanitario Elettronico',
    points: [
      'Il Fascicolo Sanitario Elettronico raccoglie online i documenti sanitari della persona.',
      'Le modalità di accesso dipendono dalla Regione: il portale nazionale indica come accedere.',
      'Per leggere o interpretare un referto rivolgiti al tuo medico.',
    ],
    sourceId: 'src-fse',
    keywords: ['fascicolo', 'fse', 'referti', 'documenti sanitari', 'spid', 'cie'],
  },
  {
    id: 'kn-movimento',
    title: 'Muoversi di più, insieme',
    points: [
      'L’Istituto Superiore di Sanità raccoglie indicazioni generali sull’attività fisica per tutte le età.',
      'Le attività di gruppo nel quartiere sono anche un’occasione per stare con altre persone.',
      'Prima di iniziare un’attività nuova, chiedi consiglio al tuo medico se hai dubbi.',
    ],
    sourceId: 'src-attivita-fisica',
    keywords: ['attività fisica', 'movimento', 'camminare', 'ginnastica', 'sport', 'muoversi'],
  },
  {
    id: 'kn-anziani',
    title: 'Dati sulla salute delle persone con più di 65 anni',
    points: [
      'PASSI d’Argento è il sistema di sorveglianza dell’ISS sulla popolazione con 65 anni e più.',
      'Pubblica dati aggregati, utili a capire bisogni e opportunità della comunità.',
      'Sono dati di popolazione: non descrivono la salute di una singola persona.',
    ],
    sourceId: 'src-passi-argento',
    keywords: ['anziani', 'over 65', 'invecchiamento', 'dati', 'statistiche', 'longevità'],
  },
];
