# Revisione di sicurezza — SaluteComune (prototipo indipendente)

Data: 2 dicembre 2026, 12:40–13:15 (Europe/Rome). Revisione manuale del codice in `src/`, con i test scritti prima di correggere.

## Come è stata fatta

- La skill `/security-review` di Claude Code richiede un repository git. Al momento della revisione la cartella non lo era, quindi la skill è **NOT RUN**: la revisione è stata fatta a mano sugli stessi temi.
- Ambito: tutto il codice dell'app (`src/`), le dipendenze dichiarate in `package.json`, `index.html` e `vite.config.ts`.
- Modello di minaccia: una persona che scrive nei campi liberi (proposta, segnalazione, domanda sulla salute) e prova a far passare soldi, contatti, luoghi privati, minori o temi clinici; oppure modifica lo stato della demo dal browser.

## Cosa non è risultato un rischio

| Tema | Esito | Evidenza |
|---|---|---|
| Iniezione di HTML o script | nessun punto vulnerabile | Nel codice non compaiono `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function` o `document.write`. React mostra i testi come testo. |
| Chiamate di rete | una sola, verso `/api/semantic` dello stesso sito (aggiornamento delle 13:50) | `tests/transparency.test.ts` fallisce se `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `EventSource` o un import da URL compaiono in `src/` fuori da `src/services/semantic.ts`. |
| Segreti e chiavi | nessuno | Non ci sono variabili `VITE_*`, chiavi o token nel codice. `.env*` è escluso da git. |
| Modelli AI | solo AI cloud facoltativa lato server (aggiornamento delle 13:50) | Nessun SDK AI tra le dipendenze (il test fallisce se compare). Il motore a regole non importa l'AI. Il registro accetta le modalità `regole` e `ai-cloud`. |
| Link esterni | sicuri | I 4 link `target="_blank"` (ISTAT, fonti di Informazioni sulla salute e di Luoghi di fiducia, repository GitHub) hanno `rel="noreferrer noopener"`. |
| Permessi nel motore | verificati | Annullare, cambiare orario e vedere le adesioni spetta a chi organizza. Partecipare richiede la maggiore età, posti liberi e nessuna sovrapposizione. I controlli sono nelle funzioni pure di `src/agents/activities.ts`, non solo nell'interfaccia. |
| Dati salvati | solo nel browser | Database IndexedDB `salutecomune-demo-v2`. Le domande sulla salute non vengono salvate. Il registro conserva solo modulo, azione ed esito. |

## Difetti trovati e corretti

1. **Guardian aggirabile con caratteri invisibili o di larghezza diversa.**
   - Problema: testi come "s​oldi" (spazio di larghezza zero), "casa mia" con spazio non separabile, "ｃａｓａ ｍｉａ" (caratteri a larghezza piena), "b­ambini" (trattino morbido) e "giovanni＠example.com" passavano i controlli.
   - Correzione: `normalizeForScreening` in `src/agents/guardian.ts` normalizza in NFKC, rimuove i caratteri di formato invisibili e uniforma gli spazi. Lo usano sia `screenRequest` sia `screenActivityText`.
2. **Numeri di telefono scritti a gruppi.** "333 123 4567" e "06 1234 5678" passavano. I pattern ora accettano spazi, punti e trattini tra le cifre, per i cellulari e i fissi. Date e orari restano ammessi (verificato con due test).
3. **Emergenza in prima persona.** "non respiro" e "non riesco a respirare" non erano riconosciuti come emergenza, perché il pattern cercava solo "non respira". Ora lo sono. Proponi e Informazioni sulla salute mostrano "In caso di emergenza chiama il 112." anche nel messaggio sui temi clinici. Non c'è nessuna valutazione automatica dell'urgenza.

Test: 12 casi nuovi in `tests/activities.test.ts` ("Guardian: testi scritti per aggirare i controlli"), con le aspettative scritte prima della correzione. Dopo la correzione passavano tutti i 191 test di allora (224 alle 14:30).

## Correzioni emerse dal controllo nel browser, legate alla fiducia

- **Attività annullata.** Prima spariva dalla settimana di chi partecipava, senza avviso. Ora resta visibile con "Annullata da chi organizza".
- **Spazio "senza barriere".** Il registro dichiarava uno spazio accessibile, ma il motore non lo verificava. Ora `chooseActivityPlace` considera solo gli spazi con `stepFree: true`.

## Non eseguito (NOT RUN) e raccomandazioni

- **`npm audit` (NOT RUN).** Invierebbe l'elenco delle dipendenze al registro npm. Da eseguire prima di una pubblicazione, con autorizzazione.
- **Content Security Policy (non aggiunta).** Un `<meta http-equiv="Content-Security-Policy">` romperebbe il server di sviluppo di Vite. Per un rilascio statico raccomandiamo `default-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`, impostata dal server.
- **`/security-review` e `/code-review ultra` (NOT RUN).** Dopo `git init` si possono lanciare da Claude Code. `/code-review ultra` è a pagamento e lo avvia chi usa Claude Code.
- **Limiti noti.** Il Guardian è a regole: riduce i casi evidenti, non garantisce di bloccare ogni formulazione. Nella demo non c'è un moderatore reale: una segnalazione nasconde l'attività, e su richiesta chi la organizza, solo a chi segnala. Lo stato nel browser si può modificare dagli strumenti per sviluppatori. Non c'è un server da proteggere, ma in un pilota i controlli del motore andrebbero ripetuti lato server.

## Aggiornamento 13:50: verifiche indipendenti e AI cloud

**Guardian.** Il controllo QA, fatto alle 13:35 in un browser pulito, ha trovato altre formulazioni che passavano: "a casa del nonno", "nel mio garage", "si paga una piccola somma", "contributo di 10 EUR", "q u o t a". Sono state corrette in `src/agents/guardian.ts`:
- luoghi privati con articolo o con possessivo (garage, cantina, giardino…);
- verbi e importi di pagamento, "EUR";
- parole scritte lettera per lettera.

Ci sono 8 test nuovi, compresi 3 controlli che devono restare ammessi ("contributo di idee", "giardino di quartiere", vocali elencate). Il benchmark resta 100/100, con l'hash invariato.

**Lettura vocale.** "Ascolta" usava la voce predefinita del browser quando mancava una voce italiana locale. Alcune voci del browser sono servizi di rete: con quelle il testo sarebbe uscito dal dispositivo. Ora la lettura usa solo voci installate (`localService`). Se non ce ne sono non parte, e la pagina lo spiega.

**AI cloud (`api/semantic.ts`).** I controlli sono descritti in `docs/AI_DATA_FLOW.md`:
- stessa origine; limiti di dimensione; Zod in ingresso e in uscita;
- Guardian prima della chiamata e sulla parola citata;
- solo codici del catalogo; timeout di 8 secondi;
- limite di frequenza per istanza; nessun testo nei log; `Cache-Control: no-store`;
- la chiave solo nelle variabili d'ambiente di Vercel.

Un test verifica che nel codice del browser non compaiano chiavi né variabili `VITE_` con segreti. Il limite di frequenza in memoria non è globale: per un pilota servono un limite condiviso e l'autenticazione.

**Ancora NOT RUN:** `npm audit`, una chiamata reale al fornitore AI, la verifica degli header di sicurezza sul dominio Vercel (definiti in `vercel.json`, da controllare dopo il deploy).

## Aggiornamento 14:15 — revisione automatica della funzione AI

Segnalazione (media): limite di frequenza aggirabile e possibile abuso dei costi del fornitore AI. Corretto:
- `POST /api/semantic` rifiuta le richieste senza `Origin`: i browser lo inviano sempre nelle POST;
- oltre al limite per IP (10 al minuto), un tetto complessivo di 30 chiamate al fornitore al minuto per istanza. Si consuma solo subito prima di una chiamata vera, dopo schema, Guardian e configurazione: richieste non valide non lo esauriscono. Se viene esaurito, l'AI risulta non disponibile e restano le regole;
- quando gli IP tracciati sono troppi, si tolgono i meno recenti invece di azzerare tutto.

Test: 2 casi nuovi in `tests/semantic.test.ts`. Restano limiti dichiarati: le intestazioni si possono falsificare e i limiti sono per istanza. Il tetto di spesa vero va impostato dal team nell'account del fornitore AI (budget mensile basso e chiave dedicata al progetto). Un limite globale con archivio esterno (per esempio Vercel KV) richiederebbe una nuova dipendenza: rimandato.

## Aggiornamento 14:25 — accesso con Clerk e copia della demo in Supabase

| Controllo | Esito | Evidenza |
|---|---|---|
| Accesso ai dati in Supabase | solo la propria riga | RLS abilitata e forzata su `demo_states`; 4 policy (select, insert, update, delete) con `auth.jwt() ->> 'sub' = user_id`; `revoke all ... from anon`. Test: `tests/transparency.test.ts` |
| Chiavi nel browser | solo publishable key | `VITE_CLERK_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`; nessuna service role key. Un test fallisce se compare un'altra variabile `VITE_*` con KEY, TOKEN o SECRET |
| Dati dal cloud | validati | `SnapshotSchema` (Zod) prima di sostituire i dati locali; limiti di lunghezza; vincolo di dimensione nella tabella |
| Dati personali dell'account | non nel database | Email e nome restano a Clerk; `cloud.ts` non legge campi del profilo Clerk (verificato da un test) |
| Telemetria di Clerk | disattivata | `telemetry={false}` su `ClerkProvider` |
| CSP | aggiornata | `script-src` e `connect-src` aggiungono solo `*.clerk.accounts.dev`, `challenges.cloudflare.com` (verifica anti-bot di Clerk), `*.protect.clerk.com` (protezione antifrode di Clerk; in `connect-src` con `:*`, `frame-src` incluso, come da documentazione Clerk) e `*.supabase.co`; `img-src` aggiunge `img.clerk.com` |
| Zod e CSP | compatibili | `z.config({ jitless: true })` in `src/main.tsx`: niente `new Function`, niente segnalazioni CSP |

Limiti: istanza Clerk di sviluppo; i testi nella copia cloud non passano un controllo lato server (restano visibili solo all'account che li ha scritti); nessuna bacheca condivisa tra account. **NOT RUN:** prova end-to-end con progetto Supabase e applicazione Clerk reali, che dipende dalla configurazione del team.

## Aggiornamento 14:30 — demo del browser legata a un solo account

Segnalazione della revisione automatica (gravità media): su un browser condiviso, uscendo dall'account la demo restava nel browser; chi accedeva dopo con un account senza copia nel cloud l'avrebbe salvata nel proprio account. Un caricamento ancora in corso di un account poteva anche concludersi dopo il cambio di account.

| Correzione | Evidenza |
|---|---|
| Il browser ricorda a quale account appartiene la demo (`localStorage`, chiave `salutecomune-account`, solo l'ID pseudonimo di Clerk) | `src/services/cloud.ts` |
| Uscendo dall'account, o trovando una sessione scaduta, la demo del browser riparte da capo (la dimensione del testo resta) | `CloudSync` in `src/components/CloudAccount.tsx`, `resetData` in `src/stores/demo.ts` |
| Se la demo nel browser è di un altro account, riparte da capo prima di leggere o salvare | `belongsToAnotherAccount`, controllato prima di `loadSnapshot` |
| Salvataggi automatici solo dopo il primo caricamento; ogni operazione di un account viene ignorata appena l'account cambia | flag `active` e `loaded` per ogni sessione; niente salvataggi tra la cancellazione e l'uscita |
| Il token di Clerk non fa ripartire la sincronizzazione | `getToken` letto da un ref, non tra le dipendenze dell'effetto |

Test: `tests/cloud.test.ts` (4 casi). Restano protetti dal database: anche con un errore nel browser, la RLS rifiuta qualsiasi scrittura con `user_id` diverso dal `sub` del token.

Scelta consapevole: la demo usata senza accesso viene salvata al primo accesso, perché il pulsante dice "Accedi per salvare". Su un computer condiviso, chi non vuole salvare la demo trovata può usare prima Accessibilità → "Ricomincia da capo". **NOT RUN:** prova end-to-end con account Clerk reali.

## Aggiornamento 15:00 — progetto Supabase reale e collegamento con Clerk

| Controllo | Esito | Evidenza |
|---|---|---|
| Regione | UE | Progetto Supabase in Central EU (Frankfurt, `eu-central-1`), piano Free |
| Migrazione | eseguita | `supabase/migrations/001_demo_states.sql` nel SQL Editor: "Success" |
| RLS | attiva e forzata | `relrowsecurity` e `relforcerowsecurity` = true; 4 policy (SELECT, INSERT, UPDATE, DELETE) solo `authenticated` |
| Privilegi | minimi | Supabase aveva dato ad `authenticated` anche TRUNCATE, REFERENCES e TRIGGER (TRUNCATE scavalca la RLS). Revocati: ora solo SELECT, INSERT, UPDATE, DELETE; `anon` nessuno. Corretto anche il file di migrazione |
| Accesso anonimo dall'esterno | negato | `GET` e `POST` su `/rest/v1/demo_states` con la sola chiave pubblica: HTTP 401, `permission denied for table demo_states` |
| Collegamento Clerk → Supabase | attivo | Integrazione Supabase attivata in Clerk (ruolo `authenticated` nei token); in Supabase, Third-Party Auth Clerk con dominio `workable-bluejay-6206.clerk.accounts.dev`: ENABLED |
| Impostazioni del progetto | prudenti | Accesso automatico dell'API alle tabelle nuove disattivato; RLS automatica sulle tabelle nuove attivata |

**NOT RUN:** salvataggio con un account reale; VoiceOver e dispositivi reali.

## Aggiornamento 15:05 — OpenRouter come secondo fornitore AI

| Controllo | Esito | Evidenza |
|---|---|---|
| Scelta del fornitore | esplicita | `AI_PROVIDER` = `openai` (predefinito) o `openrouter`; altro valore = AI spenta. Serve la chiave del fornitore scelto: quella dell'altro non basta |
| Dati inviati | invariati | Solo titolo e descrizione dopo il Guardian; nessun dato del profilo. Test: la richiesta non contiene nomi, età né la chiave |
| Schema | rigido | `response_format` json_schema `strict` + `require_parameters: true`; la risposta passa comunque da Zod, catalogo, citazione e Guardian |
| Conservazione | richiesta di non conservare | `data_collection: deny`: OpenRouter instrada solo a fornitori che non conservano né addestrano. **Non verificato da noi**; l'effetto resta quello di una richiesta |
| Errori | nessun dettaglio | HTTP non riuscito, `error`, nessuna scelta, rifiuto, risposta troncata, non JSON: tutti "non disponibile" (6 casi testati) |
| Chiave | solo server | `OPENROUTER_API_KEY` come variabile Sensitive su Vercel; mai nel bundle, nei log o nel repository; il test sul bundle la cerca anche come `sk-or-v1` |

**Nota operativa:** la chiave di prova è stata scritta in chat dal team; va considerata esposta, con limite di spesa basso e da revocare dopo l'evento.

## Aggiornamento 15:10 — Deploy su Vercel

| Controllo | Esito | Evidenza |
|---|---|---|
| Sito pubblico | online | https://salutecomune.vercel.app — `/`, `/accesso`, `/progetto`, `/trasparenza` e una pagina inesistente rispondono 200 (riscrittura SPA) |
| Intestazioni | presenti | CSP, HSTS, `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` senza fotocamera, microfono, posizione |
| CSP con Clerk | corretta dopo il primo deploy | Il primo deploy bloccava lo script antifrode di Clerk (`cdn.protect.clerk.com`); Clerk risultava comunque `ready`. Aggiunto `*.protect.clerk.com` |
| Segreti nel bundle | nessuno | Bundle scaricato dal sito: nessun `sk-or-v1`, `OPENROUTER_API_KEY`, `OPENAI_API_KEY`, `sk_test_`, `service_role`; presenti solo le chiavi pubbliche di Clerk e Supabase. `sb_secret_` compare solo come testo dentro supabase-js |
| AI senza chiave | spenta | `GET /api/semantic` → `{"available":false}`: nessuna simulazione |
| AI con chiave (15:15) | attiva | `OPENROUTER_API_KEY` come Secret solo Production, poi Redeploy. `GET` → `available: true, provider: openrouter, model: openai/gpt-4o-mini`. Chiamata reale dalla pagina (testo sintetico sulla bici): HTTP 200 in 2,1 s, interessi `ciclismo` e `riparazione` con citazione dal testo. In Proponi l'interfaccia mostra "AI cloud · modello openai/gpt-4o-mini · da confermare" |
| CSP dopo la correzione | nessuna violazione | Nuovo caricamento di `/accesso` e `/portale`: nessun errore CSP; pulsante "Accedi per salvare (facoltativo)" presente |
