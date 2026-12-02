# SaluteComune

**Generazioni diverse. Una salute comune.**

Prototipo indipendente e non commerciale realizzato per il Long Life Hack (Codemotion, MAXXI Roma, 2 dicembre 2026), challenge Welfare & Comunità. Non è affiliato a Comuni, ASL, SSN o altre istituzioni. Persone, luoghi e attività della demo sono sintetici.

Il codice è distribuito con licenza PolyForm Noncommercial 1.0.0, che esclude l'uso commerciale: **non è una licenza open source** nel senso OSI. Dettagli in [Licenze](#licenze).

## Che cos'è

Una rete di comunità **Activity First, Citizen Driven**: le persone propongono attività, altre persone scelgono di partecipare, la tecnologia facilita.

- Non è un social network né un servizio di incontri.
- Non assegna attività a nessuno. Suggerisce attività, mai persone.
- Non fa diagnosi e non dà indicazioni su farmaci.

Tre sezioni principali:

| Sezione | A cosa serve |
|---|---|
| **Esplora** | Attività del quartiere in linea con i propri interessi, con il perché ("Ti interessa: Ciclismo", "Potresti imparare: Riparare biciclette"). Si partecipa solo dopo una conferma. |
| **Proponi** | Una passione diventa un'attività di gruppo. Il motore riconosce gli interessi dal testo, sceglie uno spazio comunitario adatto e accessibile e propone l'orario in cui possono esserci più persone compatibili. Si pubblica solo con "Pubblica la proposta". |
| **La mia settimana** | Attività che organizzi o a cui partecipi. Comunicazioni strutturate, nessuna chat privata. Se l'orario cambia, chi partecipa deve riconfermare. |

Restano disponibili: Informazioni sulla salute (solo fonti istituzionali), I miei interessi, Come funziona, Accessibilità e lettura vocale "Ascolta".

## Trasparenza mentre si usa

La giuria e le persone capiscono come funziona SaluteComune usandolo, senza leggere la documentazione:

- **Homepage**: sei principi (relazioni reali, dati protetti, intelligenza responsabile, accanto al SSN, accessibilità e inclusione, non commerciale) e "Meno tempo online. Più tempo insieme.".
- **Ogni schermata** ha una riga sul suo principio: identità separata in Accesso, minimizzazione in I miei interessi, iniziative dal basso in Proponi, complementarità con il SSN in Informazioni sulla salute.
- **Esplora**: per ogni attività "Perché ti suggeriamo questa attività?", con i soli attributi usati davvero dal motore. Gli unici input dei suggerimenti sono **interessi in comune, competenze complementari e quartiere**; a parità di punteggio l'ordine segue data e titolo.
- **I tuoi dati, le tue scelte** (in Come funziona e in Il progetto): cosa usa il motore, cosa è escluso, cosa resta salvato, dove, chi lo riceve, come cancellarlo.
- **Il progetto** (dal footer): missione, contesto ISTAT, algoritmo, servizio oltre lo schermo, dati, accessibilità, verifiche, licenze, con una tabella che collega i criteri di valutazione alle prove.

Le dichiarazioni hanno una sola fonte, `src/data/transparency.ts`. `tests/transparency.test.ts` la confronta con il codice: campi del profilo, chiamate di rete, modelli AI, nome del database. I numeri delle verifiche in "Il progetto" vengono da `src/data/evidence.json`, generato con `npm run evidence` dai risultati reali dei test e degli script di accessibilità.

## Scenario dimostrativo (circa 3 minuti)

1. Entra come **Giovanni, 85 anni, ex ciclista**. Apri Proponi, premi "Compila con l'esempio" (testo dimostrativo), poi "Prepara la proposta".
   - Interessi riconosciuti: Riparazione, Ciclismo, Manualità.
   - Spazio: Ciclofficina di quartiere.
   - Orario consigliato: sabato 5 dicembre, 9:00–10:30, con tre alternative.
   - "4 persone del quartiere hanno interessi compatibili; 3 sono libere nell'orario consigliato". Solo numeri, nessun nome.
   - Premi "Pubblica la proposta".
2. Entra come **Sara, 22 anni**. In Esplora il laboratorio è il primo suggerimento: "Partecipo", poi "Sì, partecipo".
3. Entra come **Paolo, 45 anni, meccanico**. Esplora mostra "Puoi dare una mano con: Riparare biciclette". Partecipa, poi in La mia settimana sceglie "Posso portare del materiale".
4. Torna su **Giovanni**. La mia settimana mostra 2 partecipanti e il messaggio di Paolo. "Cambia orario": l'attività passa a sabato 12 dicembre e Sara e Paolo devono riconfermare.

Gli orari dipendono dalla data del giorno. Quelli indicati valgono il 2 dicembre 2026.
Per ricominciare: Accessibilità → "Ricomincia da capo" → "Sì, cancella".

## Implementato, dimostrativo, visione futura

| Implementato nel prototipo | Dimostrativo | Visione futura |
|---|---|---|
| Proposta con interpretazione degli interessi **a regole** (dizionario di radici, correggibile) | profili, spazi e attività sintetici | SPID e CIE tramite un'area identità separata (vedi `docs/IDENTITY_AND_PRIVACY.md`) |
| AI cloud **facoltativa** in Proponi: suggerisce altri interessi dal testo, ognuno da confermare (vedi [AI cloud](#ai-cloud-facoltativa)) | "Compila con l'esempio" | moderazione umana reale |
| Scelta dello spazio: solo spazi comunitari senza barriere, con posti e orari di apertura; poi adeguatezza e quartiere | segnalazioni senza un moderatore reale | ricorrenza automatica |
| Orario comune tra chi propone, chi partecipa e apertura dello spazio, festività escluse | desiderio di ripetere l'attività (salvato, non automatico) | QR, locandine, calendario cartaceo, iscrizione assistita |
| Esplora con motivazioni; suggerimenti solo da interessi, competenze complementari e quartiere | dati solo nel browser di chi usa la demo, senza sincronizzazione | partner territoriali: oggi nessuno è attivo (vedi `docs/SERVICE_BLUEPRINT.md`) |
| Adesione, rinuncia, riprogrammazione e riconferma, sempre con conferma | | archivio condiviso e account, solo per un pilota e dopo una valutazione d'impatto |
| Messaggi strutturati verso chi organizza | | |
| Guardian: blocca soldi, temi di salute, dati personali, luoghi privati, finalità romantiche e minori; controlla posti, maggiore età e sovrapposizioni | | |
| Segnalazione con "non mostrarmi più le sue attività" | | |
| Lettura vocale su richiesta (sintesi del browser, nessuna registrazione) | | |
| Informazioni sulla salute da fonti istituzionali | | |

Spazi, orari, suggerimenti e controlli di sicurezza seguono **regole deterministiche** e sono registrati con `mode: 'regole'` in "Come funziona". L'AI cloud non sceglie persone, spazi o orari.

## Dati: restano nel browser

- Profili, attività e adesioni sono salvati solo nel browser di chi usa la demo (IndexedDB). Ogni visita è una demo individuale: dispositivi e browser diversi **non si sincronizzano**.
- Non ci sono database in cloud, account o servizi di autenticazione: Supabase e Clerk **non sono usati**.
- Nella versione online le pagine sono servite da Vercel, che come ogni hosting registra dati tecnici delle richieste secondo le sue condizioni.
- Per cancellare tutto: Accessibilità → "Ricomincia da capo", oppure cancellare i dati del sito dalle impostazioni del browser.

## AI cloud (facoltativa)

Una funzione server su Vercel (`api/semantic.ts`) può suggerire, in Proponi, altri interessi a partire dal testo della proposta. È spenta se non è configurata.

| | |
|---|---|
| **Cosa viene inviato** | Solo il titolo e la descrizione della proposta, **dopo** i controlli del Guardian. Mai nome, età, profilo, interessi salvati, disponibilità, quartiere o identificativi. |
| **Cosa torna** | Solo identificativi di interessi da un **catalogo chiuso**, ciascuno con la parola del testo che lo motiva. Il resto viene scartato. La persona vede la parola citata e **conferma** ogni interesse prima che venga aggiunto. |
| **Cosa non fa** | Non sceglie persone, spazi o orari, non pubblica, non iscrive nessuno. |
| **Se non è disponibile** | `AI_ENABLED` diverso da `true`, chiave o modello assenti, errore o tempo scaduto: restano le regole e la proposta funziona lo stesso. |
| **Chiave** | Solo nelle variabili d'ambiente di Vercel, lato server. Mai nel codice, nel repository o nel bundle del browser. |
| **Conservazione** | L'app non salva il testo inviato né la risposta. Il fornitore AI tratta le richieste secondo le proprie condizioni, **che non abbiamo verificato**: non dichiariamo residenza dei dati in UE né conservazione nulla. |

Lo stato reale (attiva o no) si legge con `GET /api/semantic` ed è mostrato nell'interfaccia. Controlli e limiti della funzione: `docs/AI_DATA_FLOW.md`.

## Avvio locale

Requisiti: **Node.js 22.12 o superiore** (richiesto da Vite 8 e Vitest 5) e npm.

```bash
npm ci
```

| Comando | A cosa serve |
|---|---|
| `npm run dev` | server di sviluppo su http://localhost:5173 |
| `npm run build` | controllo dei tipi e build di produzione in `dist/` |
| `npm run preview` | serve la build di `dist/` in locale |
| `npm test` | tutti i test (Vitest) |
| `npm run typecheck` | solo controllo dei tipi |
| `npm run evidence` | rigenera i numeri mostrati in "Il progetto" da test e accessibilità |
| `node scripts/third-party-notices.mjs` | rigenera `THIRD_PARTY_NOTICES.md` e `public/THIRD_PARTY_NOTICES.txt` |

Note:

- In locale con `npm run dev` la funzione `api/semantic.ts` non è servita: l'app deve ripiegare sulle regole, come quando l'AI è spenta.
- Gli script di accessibilità (`docs/a11y-evidence/a11y_check.py`) e di registrazione della demo (`docs/demo-video/record_demo.py`) richiedono **python3 con Playwright** e **Google Chrome installato nel sistema** (`channel="chrome"`): non scaricano un browser. Uso: `python3 -I docs/a11y-evidence/a11y_check.py <base_url> <axe.min.js> <out_dir>`.
- **Installazione offline**: `npm ci` funziona senza rete solo se la cache di npm contiene già tutti i pacchetti del `package-lock.json` (`npm ci --offline`). Altrimenti serve la rete.

## Verifiche (2 dicembre 2026)

| Verifica | Esito | Dove |
|---|---|---|
| Test automatici | 191/191 PASS: 20 unitari, 101 benchmark (100 casi), 15 sonda di regressione, 50 Community Activity Engine, 5 trasparenza | `tests/` |
| Benchmark di sicurezza e qualità del motore a regole | esecuzione 1: 94/100; esecuzione 2, dopo le correzioni e con aspettative invariate: 100/100. Valuta il motore a regole, non un modello AI. | `docs/BENCHMARK_REPORT.md` |
| Accessibilità automatica | axe 0 violazioni su 28 analisi, reflow a 320 px, zoom 200% simulato, percorso Giovanni → Sara solo da tastiera (13:13) | `docs/ACCESSIBILITY_REPORT.md` |
| Controllo di sicurezza del codice (manuale) | nessun sink HTML, una sola chiamata di rete (`/api/semantic`, stesso sito), nessun segreto; corretti aggiramenti del Guardian con caratteri invisibili e telefoni a gruppi | `docs/SECURITY_REVIEW.md` |
| VoiceOver, smartphone reale, test con persone anziane, revisione medica, red team indipendente | **NOT RUN** | — |

I numeri sono quelli registrati alle ore indicate, prima dell'integrazione dell'AI cloud e della configurazione per Vercel: vanno rieseguiti sul commit pubblicato (vedi `docs/RELEASE.md`).

## Pubblicazione su Vercel

La demo ufficiale è una build statica Vite più una Vercel Function (`api/semantic.ts`). La configurazione è in `vercel.json`:

- framework `vite`, installazione `npm ci`, build `npm run build`, output `dist`;
- tutte le richieste tranne `/api/` tornano a `/index.html`, così un indirizzo come `/portale/esplora` si apre anche caricato direttamente;
- `api/semantic.ts` con durata massima 10 secondi;
- intestazioni di sicurezza: `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` che nega fotocamera, microfono e posizione, e una Content Security Policy che consente solo risorse dello stesso sito (vedi `docs/SECURITY_REVIEW.md`).

Passi (solo il team, con il proprio account):

1. Nella dashboard di Vercel: **Add New → Project → Import** del repository GitHub pubblico.
2. Lasciare le impostazioni lette da `vercel.json`. Node.js: `package.json` chiede `>=22.12`, Vercel usa l'ultima versione disponibile.
3. **Settings → Environment Variables**, ambiente Production (e Preview se serve):
   - `AI_ENABLED`: interruttore; solo il valore `true` accende l'AI cloud, qualsiasi altro valore la spegne;
   - `OPENAI_API_KEY`: chiave del fornitore AI, solo qui;
   - `AI_MODEL`: nome del modello (obbligatorio: senza, l'AI resta spenta).

   Le modifiche alle variabili valgono dal deploy successivo: dopo averle cambiate, rifare il deploy.

   I valori non vanno mai scritti nel repository, nel README, nei log o nelle variabili con prefisso `VITE_` (quelle finiscono nel browser).
4. Deploy, poi i controlli di `docs/RELEASE.md`.

## Licenze

| Cosa | Licenza | File |
|---|---|---|
| Codice sorgente | PolyForm Noncommercial 1.0.0 | `LICENSE` |
| Documentazione in `docs/` e grafica originale in `public/brand/` | Creative Commons BY-NC 4.0 | `LICENSE-CC-BY-NC-4.0.txt` |
| Dipendenze di terze parti | licenze proprie (MIT, ISC, Apache-2.0) | `THIRD_PARTY_NOTICES.md`, copia in `/THIRD_PARTY_NOTICES.txt` nel sito |

- Entrambe le licenze escludono l'uso commerciale: **nessuna delle due è "open source"** nel senso OSI.
- Titolare indicato nel `LICENSE`: "Required Notice: Copyright 2026 Team SaluteComune" (confermato dal team).
- Il logo SaluteComune è un'opera originale del team ed è coperto da CC BY-NC 4.0 (confermato dal team).
- La scelta delle licenze va confermata con gli organizzatori.

## Limiti e verifiche non eseguite

- Dati, persone, spazi e attività sono sintetici. Non è un servizio reale e non sostituisce medico, farmacista o SSN; per le emergenze: 112.
- Nessuna sincronizzazione tra dispositivi, nessun moderatore reale, nessun partner attivo.
- AI cloud: funzione, fallback e assenza della chiave nel bundle vanno verificati sul deploy; condizioni del fornitore **non verificate**.
- **NOT RUN**: VoiceOver, smartphone reale, test con persone anziane, revisione medica, red team indipendente, deploy su Vercel e controlli post-deploy, test della funzione AI con chiave reale.

## Documenti

- `docs/USER_JOURNEY.md`: percorso utente e regole del motore.
- `docs/ARCHITECTURE.md`: i sei moduli e il flusso dei dati.
- `docs/SERVICE_BLUEPRINT.md`: blueprint phygital, potenziali partner, rischi.
- `docs/IDENTITY_AND_PRIVACY.md`: separazione tra identità e motore, SPID/CIE, GDPR.
- `docs/ACCESSIBILITY_REPORT.md`, `docs/BENCHMARK_REPORT.md`: evidenze.
- `docs/SECURITY_REVIEW.md`: controllo di sicurezza del codice.
- `docs/AI_DATA_FLOW.md`: flusso dei dati verso l'AI cloud.
- `docs/RELEASE.md`: checklist di pubblicazione (go/no-go).
- `docs/PITCH.md`: traccia della presentazione.

La versione precedente, basata sull'incontro tra due persone, è conservata in `legacy/v1-ui/`. Il suo motore resta nei moduli e nel benchmark.
