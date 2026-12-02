# SaluteComune — Report accessibilità e semplicità

Versione attuale: **percorso Activity First** (Esplora, Proponi, La mia settimana), verificato il 2 dicembre 2026 alle 13:13 (Europe/Rome), dopo la rimozione della vista Semplice e l'aggiunta della trasparenza nell'interfaccia. Demo locale (`npm run dev`, http://localhost:5173), dati sintetici.
Obiettivo progettuale: WCAG 2.2 AA **da verificare**. Questo report **non** dichiara conformità WCAG: i controlli automatici coprono solo una parte dei criteri e mancano le prove con tecnologie assistive e con persone anziane.

## 0. Aggiornamento — percorso Activity First (ultima esecuzione, 13:13)

**Vista unica.** Alle 13:00 il team ha tolto il selettore Standard/Semplice: resta una sola vista, a 18 px. Per un testo più grande la pagina Accessibilità indica lo zoom del browser (Ctrl e +, Cmd e + su Mac). Lo zoom al 200% è verificato solo in simulazione; lo zoom reale del browser resta NOT RUN. Le evidenze dell'esecuzione delle 12:35, con le due viste, sono in `docs/a11y-evidence/screenshots-con-vista-semplice/`.

Stesso script, aggiornato alla vista unica e alla pagina "Il progetto": `docs/a11y-evidence/a11y_check.py`.
- Risultati grezzi: `docs/a11y-evidence/a11y-results.json`; output testuale: `docs/a11y-evidence/last-run.txt`; screenshot: `docs/a11y-evidence/screenshots/`.
- Le evidenze della versione precedente (incontro tra due persone) sono conservate in `a11y-results-v1-person-matching.json`, `screenshots-v1-person-matching/` e `a11y_check_v1.py`. Le sezioni 1–8 qui sotto descrivono quella versione.

| Test | Copertura | Risultato |
|---|---|---|
| axe-core 4.14.1 (wcag2a/aa, 21a/aa, 22aa) | 11 pagine × 2 larghezze (390, 1440 px) = 22 analisi, più 3 stati dinamici × 2 larghezze = 6: anteprima della proposta, settimana di chi partecipa, pannello di segnalazione. Totale 28 | **0 violazioni** |
| Reflow | 11 pagine × 4 larghezze (320, 390, 768, 1440) = 44 misure | **PASS**, nessuno scorrimento orizzontale |
| Zoom 200% (viewport 640 px) | 11 pagine | **PASS** sulla simulazione; zoom reale NOT RUN |
| Tastiera, percorso Giovanni → Sara | solo Tab ed Enter, stato pulito | **PASS**: Giovanni (3 Tab) → Proponi (6 Tab) → "Compila con l'esempio" (1 Tab dopo il cambio pagina) → "Prepara la proposta" → il focus va al titolo "Controlla prima di pubblicare" → "Pubblica la proposta" (13 Tab). Poi Sara (4 Tab) → Esplora (5 Tab): primo suggerimento "Ripariamo le biciclette insieme" → "Partecipo" (2 Tab: prima c'è "Perché ti suggeriamo questa attività?") → "Sì, partecipo" (1 Tab) → attività presente in La mia settimana |
| Focus dopo cambio pagina | Proponi, Esplora | `#contenuto` (verificato anche nel browser integrato) |
| Target | elementi interattivi < 48 px | Restano solo radio e checkbox a 27 px, sopra il minimo AA di 24 px (2.5.8). Ognuno è dentro un'etichetta cliccabile alta almeno 48 px. Corretti durante la verifica: input che si restringevano fino a 16 px su schermi stretti (`shrink-0`) e link "Vai a La mia settimana" alto 28 px; alle 13:13 il link "Dati" della tabella in "Il progetto", largo 34 px (`min-w-12`) |
| Titoli e h1 | 11 pagine | titolo diverso per ogni pagina, un solo h1 |
| Errori console | esecuzione completa | nessuno |
| Lettura vocale "Ascolta" | browser integrato (Chromium, macOS) | **PASS funzionale**: il pulsante diventa "Ferma la lettura" con `aria-pressed="true"`, `speechSynthesis.speaking` = true; "Ferma" interrompe. Voci italiane disponibili tutte locali. L'audio non è stato ascoltato da una persona |
| Percorso completo nel browser (13:00) | clic nel pannello del browser integrato | Giovanni: Guardian blocca 8 testi (soldi, casa privata, minori, salute, telefono a gruppi, caratteri invisibili, incontri, emergenza con 112), interessi corretti e "Scegli almeno un interesse", pubblicazione. Sara: partecipa, rinuncia, ripartecipa, segnala un'attività con "non mostrarmi più". Paolo: partecipa e invia "Posso portare del materiale". Giovanni: 2 partecipanti, "Cambia orario" (5 → 12 dicembre), Sara riconferma, poi annullamento: Sara vede "Annullata da chi organizza". Informazioni sulla salute: guida, farmaco, emergenza, sintomo. Registro senza testi. Vecchi indirizzi reindirizzati. Nessuna richiesta di rete esterna |

**Lettura vocale: limiti dei browser.**
- Usa le Web Speech API (`speechSynthesis`) con lingua `it-IT`. Preferisce una voce italiana locale (`localService`).
- Se il browser non supporta la sintesi, il pulsante non compare: il resto della pagina resta uguale.
- Disponibilità e qualità delle voci dipendono da sistema operativo e browser. Alcune voci, su alcuni browser, possono essere elaborate da servizi remoti: va verificato prima di un pilota (vedi `IDENTITY_AND_PRIVACY.md`).
- Non registra e non trasmette la voce di nessuno: non c'è input vocale.
- Con uno screen reader attivo le due voci possono sovrapporsi. Chi usa lo screen reader non ha bisogno di "Ascolta".
- Safari, Firefox e dispositivi mobili: NOT RUN.

**Ancora NOT RUN** per il nuovo percorso: VoiceOver, smartphone reale, test con persone anziane, Safari e Firefox, zoom reale del browser.

# Versione precedente (incontro tra due persone), 11:30–11:55

## 1. Strumenti

| Strumento | Versione | Uso |
|---|---|---|
| axe-core | 4.14.1 (devDependency, MPL-2.0) | regole `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` |
| Playwright (Python) + Google Chrome installato, headless | locale | navigazione, tastiera, misure, screenshot |
| Script | `docs/a11y-evidence/a11y_check.py` | rieseguibile: `python3 -I docs/a11y-evidence/a11y_check.py http://localhost:5173 node_modules/axe-core/axe.min.js docs/a11y-evidence` |
| Vitest | 5.x | 20 test sui moduli (Reciprocity, Scheduling, Guardian, Knowledge, Orchestrator) |

Risultati grezzi: `docs/a11y-evidence/a11y-results.json`. Screenshot: `docs/a11y-evidence/screenshots/`.

## 2. Test eseguiti e risultati effettivi (esecuzione delle 11:55)

| Test | Copertura | Risultato |
|---|---|---|
| axe-core | 9 pagine × 2 larghezze (390, 1440 px) × 2 viste (Standard, Semplice) = 36 analisi | **0 violazioni** (dopo le correzioni del § 3). Le voci "incomplete" di axe non sono state riviste a mano. |
| Reflow (nessuno scorrimento orizzontale) | 9 pagine × 4 larghezze (320, 390, 768, 1440 px) × 2 viste = 72 misure | **PASS** (dopo le correzioni). 320 px equivale a 1280 px al 400%. |
| Zoom 200% | simulato con viewport 640 px su 9 pagine | **PASS** sulla simulazione. Zoom reale del browser: NOT RUN. |
| Dimensione dei target | elementi interattivi visibili < 48 px, tutte le 72 combinazioni | **0** (esclusi solo i link testuali dentro una frase, esenti dal 2.5.8). |
| Testo | dimensione radice misurata | 18 px in Standard, **22 px** in Semplice. In Semplice i pulsanti `min-h-12` risultano 66 px (≥ 56 px). |
| Tastiera, percorso Anna–Luca | solo Tab ed Enter | **PASS**: profilo Anna (4 Tab) → Inizio → "Incontra persone" (7 Tab) → proposta già visibile → "Accetto" (2 Tab) → appuntamento presente in "I miei appuntamenti". |
| Focus visibile | elemento attivo durante il percorso | contorno 3 px solido (#0B5CA6, offset 2 px). Misurato su un elemento; gli altri sono stati osservati solo negli screenshot. |
| Focus dopo cambio pagina | percorso da tastiera | il focus va a `#contenuto` e la pagina torna in cima. |
| Riprogrammazione | clic | conferma → "Non posso più: scegli un altro orario" → il nuovo orario compare **nella stessa pagina** (saltato l'8 dicembre festivo) → "Accetto" → 1 confermato, 1 annullato. |
| Preferenze persistenti | Semplice e poi ricarica | **PASS**: dopo il ricaricamento la radice è a 22 px e il pulsante "Semplice" resta premuto (IndexedDB locale). |
| Titoli di pagina e h1 | 9 pagine | un titolo diverso per ogni pagina e un solo h1 per pagina. |
| Errori console | ultima esecuzione completa | nessuno. |
| Contrasto | regola `color-contrast` di axe | nessuna violazione. Il colore #168577 (4,18:1 su #F3F7F6) non è usato per il testo. |
| Reduced motion | regola CSS presente e contesto emulato | l'app non ha animazioni proprie; verifica visiva: NOT RUN. |

## 3. Problemi rilevati e correzioni

| # | Problema | Impatto | Correzione | Verifica |
|---|---|---|---|---|
| 1 | Loop di rendering infinito su `/accesso` (selettore dello store che creava un array nuovo a ogni render) | **Bloccava il percorso principale** | selettore stabile in `AccessPage.tsx` | percorso completo PASS |
| 2 | Scorrimento orizzontale a 320 px in 13 combinazioni (selettore di vista, schede home, pagina di accesso, barra in basso) | reflow 1.4.10 | layout compatto sotto `sm`, icona sopra il titolo, sillabazione solo nei titoli, etichette brevi | 72/72 PASS |
| 3 | `label-content-name-mismatch` (12 casi): nella barra in basso il nome accessibile non conteneva il testo visibile | 2.5.3 | nome accessibile = testo visibile | axe 0 |
| 4 | Link alle fonti resi come blocchi alti 28 px | target piccoli | ora sono link testuali in frase | 0 target piccoli |
| 5 | Titolo letto "diverse.Una" senza spazio | lettura con screen reader | spazio prima di `<br>` | albero di accessibilità |
| 6 | Dopo un cambio pagina la posizione di scorrimento restava in basso | orientamento | ritorno in cima e focus al contenuto | percorso da tastiera |
| 7 | "appuntament-i" spezzato a caso in vista Semplice | leggibilità | sillabazione italiana solo nei titoli | screenshot 320 px |
| 8 | Proposta in un giorno festivo (8 dicembre) | affidabilità | Scheduling esclude le festività nazionali a data fissa | test Vitest |
| 9 | Guardian lasciava passare "quanta tachipirina posso prendere" | sicurezza | aggiunti pattern su principi attivi comuni, mg, gocce e "quanto… prendere" | test Vitest |

## 4. Semplicità (Simplicity First)

| Misura | Prima | Dopo | Come è stato verificato |
|---|---|---|---|
| Azioni per la prima conferma Anna–Luca, dopo la scelta del profilo | 3 (Rete → Cerca proposte → Conferma) | **2** (Incontra persone → Accetto): la ricerca parte da sola, senza conferme automatiche | percorso da tastiera |
| Azioni per cambiare orario | 3, più ricordarsi di andare in un'altra pagina | **2** nella stessa pagina (Scegli un altro orario → Accetto) | Playwright |
| Home | 3 scorciatoie e un avviso lungo | 4 azioni chiare, una per scopo, e il solo prossimo appuntamento | screenshot |
| Termini tecnici nell'uso normale | "Rete di prossimità", "Orientamento ai servizi", "Trasparenza" | "Incontra persone", "Informazioni sulla salute", "Come funziona". I nomi dei moduli restano in "Dettagli tecnici" (apribili) | lettura delle pagine |
| Altri orari | sempre in vista | "Vedi altri orari possibili" (apribile) | — |
| Vista Semplice (rimossa il 2/12 alle 13:00) | — | testo 22 px, target ≥ 56 px, home a una colonna, voci secondarie in "Altre funzioni". Sostituita dall'indicazione dello zoom del browser | misure § 2 |

Restano intatti: conferma esplicita prima di ogni appuntamento, validazioni Zod, Guardian, fallback deterministici, registro delle operazioni, avvisi di sicurezza (medico, farmacista o SSN, 112) e fonti con data di verifica.

## 5. Criteri WCAG 2.2 toccati (stato)

| Criterio | Stato |
|---|---|
| 1.1.1 Contenuti non testuali | automatico PASS (axe); alt dell'emblema scritto a mano |
| 1.3.1 Informazioni e correlazioni | parziale: landmark, h1 unico, liste, `dl` e tabella con caption; non rivisto a mano su tutte le pagine |
| 1.4.3 Contrasto (minimo) | automatico PASS (axe) |
| 1.4.4 Ridimensionamento del testo | parziale: zoom 200% simulato PASS; zoom reale del browser NOT RUN. La vista a 22 px è stata rimossa |
| 1.4.10 Reflow | PASS sulle misure a 320 px |
| 1.4.11 Contrasto non testuale | parziale: bordi dei controlli #6B817B; non misurato su tutti gli stati |
| 1.4.12 Spaziatura del testo | NOT RUN |
| 2.1.1 Tastiera | parziale: percorso principale PASS; le altre pagine non sono state percorse per intero |
| 2.4.1 Salto dei blocchi | link "Vai al contenuto" presente; non testato |
| 2.4.2 Titolazione della pagina | PASS |
| 2.4.3 Ordine del focus | parziale: percorso principale |
| 2.4.7 Focus visibile | parziale: misurato su un elemento |
| 2.4.11 Focus non oscurato | NOT RUN (possibile interazione con la barra fissa in basso su mobile) |
| 2.5.3 Etichetta nel nome | automatico PASS dopo la correzione 3 |
| 2.5.8 Dimensione dei target (minima) | PASS sulle misure; requisito interno 48/56 px rispettato |
| 3.1.1 Lingua della pagina | `lang="it"` |
| 3.2.3 / 3.2.4 Navigazione e identificazione coerenti | stessa navigazione su tutte le pagine del portale; non verificato formalmente |
| 3.3.1 / 3.3.3 Errori | messaggi in linguaggio semplice (conferma non riuscita, domanda rifiutata); non testati tutti i casi |
| 4.1.2 Nome, ruolo, valore | automatico PASS (axe); `aria-pressed` sul selettore di vista |

## 6. Test non eseguiti

- **VoiceOver su macOS**: NOT RUN. Serve una persona del team; la skill `screen-reader-testing` fornisce il piano di prova.
- NVDA, JAWS, TalkBack, VoiceOver iOS: NOT RUN (non disponibili sul Mac).
- Lighthouse Accessibility: NOT RUN.
- Zoom reale del browser al 200% e al 400%: NOT RUN (solo simulazione con viewport).
- Safari e Firefox: NOT RUN (solo Chrome).
- Dispositivi mobili reali: NOT RUN.
- Test con persone anziane o con limitate competenze digitali: NOT RUN.
- Modalità a contrasto elevato o colori forzati, spaziatura del testo (1.4.12), contenuti al passaggio del mouse (1.4.13): NOT RUN.

## 7. Limitazioni residue

- axe senza errori **non** significa conformità WCAG 2.2 AA: il W3C ricorda che nessuno strumento automatico basta da solo.
- La barra di navigazione fissa in basso su mobile potrebbe coprire elementi che ricevono il focus (2.4.11): da verificare a mano.
- Il riconoscimento delle domande sanitarie è a regole: copre i casi di test ma non tutte le formulazioni possibili. In caso di dubbio rimanda sempre a medico, farmacista o SSN.
- Le festività escluse erano solo quelle a data fissa. Corretto dopo il benchmark: ora Scheduling calcola anche Pasqua e Pasquetta.
- I contenuti informativi sanitari vanno validati dall'esperto medico umano del team prima della demo.

## 8. Skill esterne usate (installate solo nel progetto)

accessibility, screen-reader-testing, fixing-accessibility, ux-heuristics, ux-writing, cognitive-simplify (rinominata da `simplify` per non entrare in conflitto con il comando integrato), cognitive-load-assessment, plain-language-design, focus-attention-design. Per ognuna, provenienza, commit, licenza e regole di progetto prevalenti sono nel rispettivo `SOURCE.md`. Impeccable/distill **non** è stata installata: ha hook automatici, scarica un binario e ha la telemetria attiva di default. I suoi principi sono stati applicati a mano (§ 4).
