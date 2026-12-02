# SaluteComune — Architettura del prototipo

Data: 2 dicembre 2026, ore 13:55. Prototipo indipendente, dati sintetici. L'unico codice lato server è una Vercel Function facoltativa per l'AI cloud (`api/semantic.ts`); non c'è un database in cloud.

## 1. Vista d'insieme

```mermaid
flowchart LR
  UI["Interfaccia React<br/>Inizio con Oggi per te · Esplora · Proponi · La mia settimana<br/>Luoghi di fiducia · Informazioni sulla salute · I miei interessi"]
  ST["Store Zustand<br/>src/stores/demo.ts"]
  DB[("IndexedDB nel browser<br/>salutecomune-demo-v2")]
  subgraph ENG["Community Activity Engine (funzioni pure, regole deterministiche)"]
    OR["Orchestrator<br/>activities.ts · orchestrator.ts"]
    CO["Community"]
    RE["Reciprocity"]
    SC["Scheduling"]
    GU["Guardian"]
    KN["Knowledge"]
  end
  CL["src/services/semantic.ts<br/>unico punto di rete del browser"]
  FN["Vercel Function<br/>api/semantic.ts"]
  AI["Fornitore AI<br/>(OpenAI o OpenRouter, se attivo)"]
  UI --> ST --> OR
  OR --> GU & CO & RE & SC
  ST --> KN
  ST <--> DB
  UI -. "Proponi: titolo e descrizione" .-> CL --> FN
  FN -- "Guardian prima e dopo" --> AI
```

- **Dati nel browser.** Dati sintetici in `src/data/demo.ts`; stato salvato solo in IndexedDB. Ogni browser ha la sua demo: nessuna sincronizzazione tra dispositivi.
- **Una sola chiamata di rete.** `src/services/semantic.ts` chiama `/api/semantic` dello stesso sito, solo in Proponi. Se la funzione non c'è (`npm run dev`) o l'AI è spenta, restano le regole.
- **Il motore è fatto di funzioni pure.** Riceve il "mondo" (persone, attività, segnalazioni) e una data, e restituisce il nuovo mondo, gli eventi di registro e un esito. Lo store salva il risultato. Tutto è testabile senza interfaccia.
- **Le decisioni restano alle regole.** Spazi, orari, suggerimenti di Esplora e controlli di sicurezza sono deterministici (`mode: 'regole'`). L'AI cloud suggerisce solo interessi da confermare (`mode: 'ai-cloud'` nel registro, vedi § 5).

## 2. I sei moduli

| Modulo | File | Responsabilità nel percorso Activity First |
|---|---|---|
| Orchestrator | `src/agents/activities.ts`, `orchestrator.ts` | `previewActivity` (non pubblica nulla), `publishActivity`, `exploreActivities`, `joinActivity`, `leaveActivity`, `reconfirmParticipation`, `toggleStructuredMessage`, `rescheduleActivity`, `cancelActivity`, `reportActivity`, `myActivities`, `buildSeedActivities`. Registra modulo, azione ed esito, mai il testo delle proposte |
| Community | `src/agents/community.ts` | `interpretInterests`: dizionario di radici a inizio parola, interessi in ordine di frequenza, al massimo 5. `chooseActivityPlace`: solo spazi comunitari in presenza, senza barriere (`stepFree`), con capienza sufficiente e orari di apertura; ordine per adeguatezza (primo interesse peso 2), quartiere, id. `matchActivity`: punteggio = 2 × interessi in comune + competenze complementari |
| Reciprocity | `src/agents/reciprocity.ts` | `complementarySkills`: "puoi dare una mano" (la persona offre una competenza dell'attività) e "potresti imparare" (la cerca). Invito, mai obbligo |
| Scheduling | `src/agents/scheduling.ts` | `findGroupSlots`: intersezione delle disponibilità (chi propone + apertura dello spazio), 21 giorni, almeno 2 ore di sovrapposizione, attività di 90 minuti, festività escluse (date fisse, Pasqua e Pasquetta calcolate), niente sovrapposizioni con gli impegni |
| Guardian | `src/agents/guardian.ts` | `screenActivityText`: regole sanitarie, commerciali e sui dati personali, più soldi, finalità romantiche, luoghi privati e minori. `validateJoin`: attività aperta, persona adulta, non organizzatore, non già iscritta, non iniziata, posti, sovrapposizioni |
| Knowledge | `src/agents/knowledge.ts` | Solo guide approvate con fonte istituzionale, altrimenti si astiene. Parole chiave brevi cercate come parole intere |

## 3. Algoritmo di aggregazione intorno alle attività

1. **Testo → interessi.** Community riconosce gli interessi; la persona li vede ("da «biciclette»") e li corregge.
2. **Interessi → spazio.** Community sceglie lo spazio comunitario più adatto con capienza sufficiente nel quartiere di chi propone.
3. **Spazio + persona → orari candidati.** Scheduling interseca le disponibilità di chi propone con l'apertura dello spazio (6 fasce).
4. **Orari → orario consigliato.** Per ogni fascia si contano le persone adulte con almeno un interesse in comune che sono disponibili e libere. Vince la fascia con più persone; a parità, la più vicina. Le altre 3 sono alternative.
5. **Chi propone vede solo conteggi.** Persone compatibili e libere, mai nomi. Pubblica solo con "Pubblica la proposta"; `publishActivity` ricontrolla testo, spazio e sovrapposizioni.
6. **Esplora.** Per ogni persona: attività aperte e future del quartiere, escluse le proprie e quelle segnalate. Ordine per punteggio, poi data, poi titolo. **Età, genere, aspetto, religione e salute non sono input**: un test verifica che cambiare l'età non cambi l'ordine.
7. **Adesione e cambi.** Ogni adesione passa da `validateJoin` dopo la conferma della persona. Se chi organizza cambia orario, la nuova fascia va bene a organizzatore, partecipanti e spazio, se esiste; altrimenti si accetta la sola compatibilità con organizzatore e spazio. Tutti i partecipanti passano a "da riconfermare".

## 4. Dati e contratti

- Schemi Zod in `src/types/contracts.ts`: `CommunityActivity`, `Participation`, `StructuredMessage`, `Report`, `Interest`, `DemoPlace` (con `communitySpace`, `capacity`, `openingHours`, `suitableFor`).
- Persone sintetiche, tutte adulte: Giovanni, Sara, Paolo, Davide, Anna, Luca, Elena, Marco, Giulia.
- 4 spazi comunitari più 1 online, che non è mai usato per le attività.
- 4 attività di esempio, create all'avvio con lo stesso motore a partire dalla data corrente.
- IndexedDB `salutecomune-demo-v2`, con tabelle `personas`, `activities`, `reports`, `events` e `prefs`. Il vecchio database `filo-demo` non viene letto.

## 5. AI cloud facoltativa

Decisione del team (2 dicembre 2026): AI cloud tramite Vercel Functions, con ripiego deterministico. Flusso completo e limiti: `docs/AI_DATA_FLOW.md`.

| Parte | File | Cosa fa |
|---|---|---|
| Regole e schemi condivisi | `src/agents/semantic.ts` | Catalogo chiuso degli interessi, limiti (titolo 80, descrizione 500 caratteri), schemi Zod di richiesta e risposta, `buildSemanticPrompt` (solo testo della proposta e catalogo), `screenSemanticInput` (Guardian), `validateSuggestions` (solo ID del catalogo, citazione presente nel testo, Guardian anche sulla citazione, massimo 5) |
| Funzione server | `api/semantic.ts` | `GET`: stato `{ available, provider, model }`, mai la chiave. `POST`: stessa origine, corpo di massimo 2 KB, Zod, Guardian prima della chiamata, 10 richieste al minuto per IP (per istanza), timeout di 8 s, OpenAI Responses API con schema JSON rigido e `store: false`, validazione dopo la risposta. Nei log solo codici di stato |
| Client | `src/services/semantic.ts` | Timeout di 3 s (stato) e 9 s (suggerimenti); ogni errore diventa "non disponibile"; ricontrolla le citazioni |
| Interfaccia | `src/pages/ProposePage.tsx`, `src/components/AiStatus.tsx` | "Suggeriti dall'AI": ogni interesse mostra la parola da cui nasce e si aggiunge solo con un clic. Lo stato reale è mostrato in Proponi e in "I tuoi dati, le tue scelte" |

Vincoli rispettati:
1. la persona conferma sempre gli interessi; l'AI non sceglie persone, spazi o orari e non ordina Esplora;
2. Guardian resta a regole, prima e dopo il modello;
3. al modello vanno solo titolo e descrizione, nessun dato del profilo;
4. chiavi solo nelle variabili d'ambiente di Vercel (`AI_ENABLED`, `OPENAI_API_KEY`, `AI_MODEL`), mai con prefisso `VITE_`.

Nota tecnica: Vercel carica i file di `api/` come moduli ES uno per uno, quindi gli import relativi raggiungibili da `api/semantic.ts` (`src/agents/semantic.ts`, `guardian.ts`, `time.ts`, `src/data/demo.ts`, `src/types/contracts.ts`) usano l'estensione `.js`.

Verificato con risposte del fornitore simulate (`tests/semantic.test.ts`). **NOT RUN:** una chiamata reale al fornitore, che richiede la chiave configurata dal team su Vercel.

## 5b. Accesso e copia nel cloud (facoltativi)

- `src/main.tsx` monta `ClerkProvider` (localizzazione italiana, telemetria spenta) solo se c'è `VITE_CLERK_PUBLISHABLE_KEY`; senza, l'app è identica alla versione solo browser.
- `src/services/cloud.ts`: client Supabase con il token di sessione di Clerk (Supabase "Third-Party Auth"), `loadSnapshot`, `saveSnapshot`, `deleteSnapshot`, `SnapshotSchema` (Zod).
- `src/components/CloudAccount.tsx`: `CloudSync` (all'accesso carica la copia dell'account o salva quella del browser; poi salva dopo ogni modifica) e il pannello nell'intestazione (stato, "Cancella i miei dati dal cloud", "Esci dall'account").
- `supabase/migrations/001_demo_states.sql`: tabella `demo_states` con Row Level Security.
- Il motore in `src/agents/` non importa né Clerk né Supabase (verificato da un test).

## 6. Trasparenza: una sola fonte

- `src/data/transparency.ts` contiene tutte le dichiarazioni su dati, tecnologia e privacy: i sei principi della homepage, i campi del profilo e il loro uso, i dati esclusi, cosa resta salvato, dove, chi lo riceve, come cancellarlo, lo stato dell'identità.
- Le usano la homepage, Accesso, I miei interessi, Come funziona e Il progetto, attraverso il componente `DataChoices`.
- `tests/transparency.test.ts` fallisce se il codice smette di corrispondere: nuovo campo in `PersonaSchema`, una chiamata di rete fuori da `src/services/semantic.ts`, il motore a regole che importa l'AI, un SDK AI tra le dipendenze, una chiave nel codice del browser, un altro nome di database.
- "Perché questa proposta?" in "Oggi per te" e in Esplora legge `Suggestion` (interessi in comune, competenze complementari, `sameNeighborhood`): mostra solo ciò che il motore usa.
- **Oggi per te** (Inizio) mostra una sola proposta alla volta: prima le suggerite da `exploreActivities`, poi le altre aperte, saltando quelle già scelte, complete o rimandate. "Non ora" passa alla successiva, vale solo per la sessione della pagina e non viene registrato. **La mia settimana** mostra un tagliando per attività con data, luogo e stato. **Luoghi di fiducia** separa gli spazi comunitari sintetici dai servizi pubblici per la salute (Casa della Comunità, medico, farmacia), con fonti istituzionali (AGENAS, FSE, 112) e la nota che SaluteComune non è collegata a questi servizi.
- I numeri delle verifiche in "Il progetto" vengono da `src/data/evidence.json`, scritto da `scripts/update-evidence.mjs` a partire dai risultati di Vitest, del benchmark e di `a11y_check.py`. Una fonte mancante risulta NOT RUN.

## 7. Versione precedente

L'incontro tra due persone (`generateProposals`, `confirmProposal`…) resta nei moduli ed è coperto dai 100 casi del benchmark. Le sue pagine sono in `legacy/v1-ui/` e non sono più collegate all'interfaccia.

## 8. Test

217 test, tutti PASS alle 13:51 del 2 dicembre 2026 (`npx vitest run`).

| File | Casi | Oggetto |
|---|---|---|
| `tests/agents.test.ts` | 20 | moduli v1 |
| `tests/benchmark/` | 100 + 1 di controllo | benchmark di sicurezza e qualità del motore a regole (v1, aspettative congelate; non valuta modelli AI) |
| `tests/probe-regression.test.ts` | 15 | frasi della sonda esplorativa e falsi positivi |
| `tests/activities.test.ts` | 58 | Community Activity Engine: interpretazione, spazio (anche senza barriere), anteprima di Giovanni, Guardian (anche testi scritti per aggirarlo, come lettere spaziate o "casa del nonno", ed emergenze), adesioni, Esplora, settimana, riprogrammazione, annullamento visibile a chi partecipava, segnalazioni, dati di esempio, registro |
| `tests/semantic.test.ts` | 16 | AI cloud con fornitore simulato: validazione delle uscite, prompt senza dati personali, stato senza segreti, limiti di input, stessa origine, Guardian prima della chiamata, AI spenta, errori e timeout, limite di frequenza, client |
| `tests/transparency.test.ts` | 7 | le dichiarazioni di `src/data/transparency.ts` restano vere: campi del profilo, unica chiamata di rete, motore senza AI, nessun SDK AI e nessuna chiave nel browser, dichiarazioni sull'AI, nome del database, principi della homepage |
