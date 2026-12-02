/**
 * Unica fonte di verità per le dichiarazioni su dati, tecnologia e privacy mostrate nell'interfaccia
 * (homepage, Accesso, I miei interessi, Esplora, Proponi, Come funziona, Il progetto).
 *
 * Ogni voce descrive la configurazione reale di questo prototipo. `tests/transparency.test.ts` la confronta con il
 * codice: se si aggiunge un campo al profilo, una chiamata di rete o un modello AI, il test fallisce finché questo file
 * non viene aggiornato.
 */
import type { Persona } from '../types/contracts';
import { DB_NAME } from '../services/db';
import { authEnabled, cloudEnabled } from '../services/cloud';

/** Motore delle attività: regole deterministiche. Spazi, orari, suggerimenti e controlli non usano modelli AI. */
export const ENGINE = {
  mode: 'regole' as const,
  /** Il motore (spazi, orari, suggerimenti, Guardian) non usa modelli AI. L'AI cloud è un passaggio separato: vedi `AI`. */
  aiInEngine: false,
  short: 'Spazi, orari e suggerimenti seguono regole verificabili',
  explanation:
    'Spazi, orari, suggerimenti e controlli di sicurezza seguono regole fisse e verificabili, registrate con modalità “regole”. L’AI non sceglie persone, spazi o orari.',
  nextStep:
    'L’AI cloud, quando è attiva, fa una cosa sola: in Proponi suggerisce altri interessi a partire dal testo. Li aggiungi tu, uno per uno.',
};

/**
 * AI cloud (facoltativa): riconoscimento semantico degli interessi in Proponi, tramite una funzione server su Vercel.
 * Lo stato reale (attiva o no, fornitore, modello) arriva a runtime da GET /api/semantic.
 */
export const AI = {
  title: 'AI cloud per riconoscere gli interessi',
  scope:
    'Solo in Proponi: suggerisce interessi da un catalogo chiuso a partire dal titolo e dalla descrizione della proposta. Ogni suggerimento mostra la parola da cui nasce e lo aggiungi tu.',
  sent: 'Solo il titolo e la descrizione della proposta, dopo i controlli del Guardian.',
  notSent: 'Mai nome, età, profilo, interessi salvati, disponibilità, quartiere o identificativi.',
  returns: 'Solo codici di interessi del catalogo, con la parola del testo che li motiva. Il resto viene scartato.',
  retention:
    'L’app non salva il testo inviato né la risposta, e la funzione non li scrive nei log. Il fornitore AI tratta le richieste secondo le sue condizioni, che non abbiamo verificato. Con OpenRouter chiediamo di usare solo fornitori che non conservano le richieste né le usano per addestrare i modelli: è una richiesta che il servizio applica, non una garanzia che abbiamo verificato.',
  never: 'L’AI non sceglie persone, spazi o orari, non pubblica e non iscrive nessuno.',
  fallback: 'Se l’AI non è configurata o non risponde, restano le regole: la proposta funziona lo stesso.',
  where: 'Funzione server su Vercel (POST /api/semantic). La chiave del fornitore resta sul server, mai nel browser.',
};

/** Dove risiedono i dati e chi li riceve. */
export const STORAGE = {
  dbName: DB_NAME,
  where: 'In questo browser, sul tuo dispositivo. Nel cloud solo se scegli di accedere con un account',
  detail: `Database del browser (IndexedDB “${DB_NAME}”). Se accedi, una copia della demo va nel database Supabase, legata a un codice anonimo dell’account; il browser ricorda quel codice (localStorage) per far ripartire la demo da capo quando esci, così un altro account non la vede.`,
  /** Invii verso l'esterno previsti dal codice, ciascuno solo a una condizione. */
  externalServices: [
    'Fornitore AI cloud (OpenAI oppure OpenRouter, che inoltra la richiesta al fornitore del modello), tramite la funzione /api/semantic, solo se l’AI è attiva',
    'Clerk, servizio di accesso: email e accesso, solo se scegli di accedere',
    'Supabase, database: copia della demo con un codice anonimo dell’account, solo dopo l’accesso',
  ] as string[],
  externalServicesText:
    'Solo se l’AI cloud è attiva: titolo e descrizione della proposta passano dalla funzione del sito al fornitore AI. Solo se accedi: Clerk gestisce email e accesso; Supabase conserva la copia della demo con un codice anonimo dell’account, mai email o nome. I link alle fonti istituzionali si aprono solo se li scegli.',
  cloud: cloudEnabled
    ? 'Accesso facoltativo. Se accedi, la demo viene salvata nel database Supabase e la ritrovi su altri dispositivi. Ogni account legge e scrive solo la propria copia (Row Level Security). Senza accesso tutto resta nel browser. Le pagine sono servite da Vercel, che registra dati tecnici delle richieste secondo le sue condizioni.'
    : 'In questa versione l’accesso e il salvataggio nel cloud non sono attivi: profili, attività e adesioni restano nel browser e non si sincronizzano tra dispositivi. Nella versione online le pagine sono servite da Vercel, che registra dati tecnici delle richieste secondo le sue condizioni.',
  access: 'Senza accesso: solo chi usa questo browser. Con l’accesso: solo il tuo account. Nella demo non ci sono operatori né un moderatore reale.',
  deletion:
    'Accessibilità → “Ricomincia da capo” cancella i dati in questo browser (da connesso, anche la copia nel cloud riparte da capo). “Cancella i miei dati dal cloud”, in alto accanto al profilo, elimina la copia nel cloud. Puoi anche cancellare i dati del sito dalle impostazioni del browser.',
};

/**
 * Campi del profilo e uso reale. Ogni campo di `Persona` deve comparire qui (lo verifica il test).
 * `usedForSuggestions`: entra nei suggerimenti o nelle proposte di attività.
 */
export const PERSONA_FIELDS: Record<keyof Persona, { label: string; use: string; usedForSuggestions: boolean }> = {
  id: { label: 'Identificativo', use: 'Codice tecnico del profilo dimostrativo.', usedForSuggestions: false },
  name: { label: 'Nome', use: 'Visibile a chi organizza le attività a cui partecipi e, se organizzi tu, a chi vede la tua attività.', usedForSuggestions: false },
  age: {
    label: 'Età',
    use: 'Solo per verificare che le attività siano tra persone adulte. Non ordina mai i suggerimenti.',
    usedForSuggestions: false,
  },
  description: { label: 'Presentazione', use: 'Breve testo del profilo dimostrativo. Il motore non la legge.', usedForSuggestions: false },
  offers: { label: 'Competenze che offri', use: 'Per mostrarti dove puoi dare una mano.', usedForSuggestions: true },
  seeks: { label: 'Cosa vorresti imparare', use: 'Per mostrarti cosa potresti imparare.', usedForSuggestions: true },
  interests: { label: 'Interessi dichiarati', use: 'Per suggerirti attività in linea con ciò che ti piace.', usedForSuggestions: true },
  availability: {
    label: 'Disponibilità settimanali',
    use: 'Per proporre l’orario in cui possono esserci più persone.',
    usedForSuggestions: true,
  },
  neighborhood: { label: 'Quartiere', use: 'Per suggerire attività e spazi vicini. Nessuna posizione GPS.', usedForSuggestions: true },
  preferredMode: {
    label: 'Preferenza in presenza o a distanza',
    use: 'Usata solo dalla versione precedente: le attività sono sempre in presenza.',
    usedForSuggestions: false,
  },
  selectable: { label: 'Profilo selezionabile', use: 'Impostazione tecnica della demo.', usedForSuggestions: false },
};

/** Informazioni che il prototipo non raccoglie e non usa. */
export const DATA_EXCLUDED = [
  'Diagnosi, referti ed esami',
  'Farmaci e terapie',
  'Profilazione sanitaria o stime di rischio',
  'Posizione GPS o geolocalizzazione continua',
  'Foto, aspetto, attrattività o classifiche delle persone',
  'Telefono, email e indirizzi',
];

/** Cosa resta salvato nel browser. */
export const DATA_STORED = [
  'I profili dimostrativi e le scelte su interessi e competenze',
  'Le attività proposte, le adesioni e i messaggi già pronti',
  'Le segnalazioni',
  'Il registro delle operazioni: solo modulo, azione ed esito, mai i testi',
];

/** Cosa non viene salvato. */
export const DATA_NOT_STORED = [
  'Le domande scritte in Informazioni sulla salute',
  'Il testo inviato all’AI cloud e la sua risposta',
  'La voce: “Ascolta” usa solo voci installate sul dispositivo e non registra nulla',
];

/** Identità: stato reale e proposta per un pilota. */
export const IDENTITY = {
  today: authEnabled
    ? 'Accesso facoltativo con email tramite Clerk, solo per salvare la demo nel cloud. Il motore delle attività non vede email né nome: usa i profili dimostrativi. Non chiediamo documenti né dati sanitari.'
    : 'Nessun account: non chiediamo nome, email o documenti. Scegli un profilo dimostrativo.',
  pilot:
    'In un pilota, l’accesso con SPID o CIE resterebbe in un’area separata: il motore delle attività vedrebbe solo uno pseudonimo, mai dati sanitari. Oggi non è attivo.',
};

/** I sei principi della homepage. Ogni testo è vero per questa versione. */
export const PILLARS = [
  { key: 'relazioni', title: 'Relazioni reali', text: 'Attività di gruppo in spazi di quartiere. La comunità oltre lo schermo.' },
  { key: 'dati', title: 'Dati protetti', text: cloudEnabled
      ? 'Nessun dato sanitario. Profilo e attività restano nel tuo browser; nel cloud solo se scegli di accedere, e solo nella tua copia.'
      : 'Nessun dato sanitario. Profilo e attività restano nel tuo browser, non in un database cloud.' },
  { key: 'regole', title: 'Intelligenza responsabile', text: 'Regole verificabili per spazi, orari e suggerimenti. L’AI propone solo interessi: decidi tu.' },
  { key: 'ssn', title: 'Accanto al SSN', text: 'Complementare ai servizi pubblici, mai al posto di medico o farmacista.' },
  { key: 'accessibile', title: 'Accessibilità e inclusione', text: 'Una sola interfaccia per tutte le età: tastiera, lettura vocale, testo più grande, linguaggio semplice.' },
  { key: 'non-commerciale', title: 'Non commerciale', text: 'Nessuna pubblicità, nessuna vendita o monetizzazione dei dati.' },
] as const;
