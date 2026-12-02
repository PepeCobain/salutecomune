# SaluteComune — Report accessibilità e semplicità

Versione attuale: **percorso Activity First** con palette v2 (sfondo crema) e Universal Design, verificata il 2 dicembre 2026 alle **14:14–14:16** (Europe/Rome). Demo locale (`npm run dev`, http://localhost:5173), dati sintetici, Chrome headless via Playwright.
Obiettivo progettuale: WCAG 2.2 AA **da verificare**. Questo report **non** dichiara conformità WCAG: i controlli automatici coprono solo una parte dei criteri e mancano le prove con tecnologie assistive e con persone anziane.

## 0. Aggiornamento — palette v2, Universal Design, "Testo più grande" (ultima esecuzione, 14:14)

**Una sola interfaccia per tutte le età.** Il selettore Standard/Semplice è stato tolto alle 13:00 e non torna. Testo di base 18 px (`html { font-size: 112.5% }`, misurato 18 px). `Button` e `LinkButton` hanno `min-h-[56px]` (`src/components/ui.tsx`): misurati 56 px con testo normale e 60 px con testo grande. Nella pagina Accessibilità c'è l'opzione **"Testo più grande"**: una checkbox reale che porta il testo di base a 22 px in tutte le pagine (classe `testo-grande` su `<html>`, 137,5%, come il token "facilitata" del kit).
- La scelta resta nel browser: Dexie `db.prefs`, chiave `textSize`, valori `normale` o `grande`. `src/main.tsx` la legge prima del primo render (`src/services/textSize.ts`).
- "Ricomincia da capo" (`resetDemo`) svuota tutte le prefs, quindi il testo torna normale. La pagina lo dice e la classe viene tolta subito.

Comandi eseguiti (output in `docs/a11y-evidence/`):
- `python3 -I docs/a11y-evidence/a11y_check.py http://localhost:5173 node_modules/axe-core/axe.min.js docs/a11y-evidence > docs/a11y-evidence/last-run.txt` → `a11y-results.json`, `screenshots/`
- `python3 -I docs/a11y-evidence/contrast_check.py src/styles.css docs/a11y-evidence http://localhost:5173` → `contrast-run.txt`, `contrast-results.json`
- `python3 -I docs/a11y-evidence/text_size_reset_check.py` → `text-size-reset.txt`

| Test | Copertura | Risultato |
|---|---|---|
| axe-core 4.14.1 (wcag2a/aa, 21a/aa, 22aa) | 12 pagine (aggiunta "luoghi", `/portale/luoghi`) × 4 larghezze (320, 390, 768, 1440) = 48 analisi. Più 3 stati dinamici × 2 larghezze (390, 1440) = 6, e 12 pagine con testo grande a 390 = 12. **Totale 66**. Campo `axeWidths` in `a11y-results.json`: `[320, 390, 768, 1440]` (calcolato dai dati) | **PASS: 0 violazioni** |
| Reflow, testo normale | 12 pagine × 4 larghezze = 48 misure, più 6 stati dinamici | **FAIL su 1**: "Il progetto" a 320 px (larghezza documento 349 px). Causa: la tabella "Criteri di valutazione e dove si vedono" larga 480 px, modificata alle 14:11 in `src/pages/ProjectPage.tsx`. Tutte le altre: PASS |
| Reflow, testo grande | 12 pagine × 320 e 390 px = 24 misure | **FAIL su 3**: "Il progetto" a 320 e 390 (417 px, stessa tabella); "La mia settimana" a 320 (331 px): l'etichetta di stato "Organizzi" (153 px) nel biglietto di `src/components/ticket.tsx` non sta accanto al blocco data |
| Zoom 200% (viewport 640 px) | 12 pagine | **PASS sulla simulazione**; zoom reale del browser NOT RUN |
| Tastiera, percorso Giovanni → Sara | solo Tab ed Enter, stato pulito | **PASS**: Giovanni (3 Tab) → Proponi (12 Tab) → focus su `#contenuto` → "Compila con l'esempio" (1) → "Prepara la proposta" (5) → focus su "Controlla prima di pubblicare" → "Pubblica la proposta" (13). Sara (4) → Esplora (5) → "Partecipo" su "Ripariamo le biciclette insieme" (2) → **focus sulla conferma** → "Sì, partecipo" (1 Tab) → attività presente in La mia settimana. Nessun fallback con clic |
| Testo più grande | attivazione, ricarica, disattivazione, reset | **PASS**: 18 → 22 px; salvato `grande`; dopo la ricarica 22 px e checkbox selezionata; disattivato 18 px. Al primo inserimento di React nel DOM la classe è già su `<html>`. Dopo "Ricomincia da capo": 18 px, preferenza cancellata, checkbox non selezionata, anche dopo la ricarica |
| Target | elementi interattivi < 48 px | Solo checkbox e radio da 27 px (33 px con testo grande), sopra il minimo AA di 24 px (2.5.8). Ognuno è dentro un'etichetta cliccabile alta 54–56 px (misurato su Accessibilità, Proponi e pannello di segnalazione) |
| Contrasto, token | 45 coppie testo/fondo e bordo/fondo usate nel codice | **PASS 45/45** (tabella sotto) |
| Contrasto, DOM | 12 pagine a 390 px: 21 coppie testo/fondo e 7 bordo/fondo realmente rese | **PASS**: 0 testi sotto soglia, 0 bordi di input sotto 3:1. Minimo: #176B58 su #FFEBC2, 5,46:1 |
| Focus visibile | Tab nella pagina Accessibilità | 3 px solido #0B5CA6 su link, pulsanti e checkbox |
| Titoli e h1 | 12 pagine | titolo diverso per ogni pagina, un solo h1 |
| Errori console | esecuzione completa | nessuno |

**Correzioni fatte durante la verifica (14:10–14:14).**
- `src/components/suggestion.tsx` (`JoinConfirm`), su richiesta del team lead: prima, dopo Enter su "Partecipo", il focus andava perso (BODY o MAIN) e "Sì, partecipo" non era raggiungibile in modo affidabile. Ora il riquadro di conferma riceve il focus (`tabIndex=-1`, `role="group"`, `aria-labelledby` sulla domanda). Vale anche per "Oggi per te".
- `docs/a11y-evidence/a11y_check.py`: dopo un cambio pagina lo script aspetta l'h1 della nuova pagina prima di premere Tab. Senza questa attesa i Tab finivano sul contenuto della pagina precedente.

**Palette v2 — contrasto calcolato con la formula WCAG della luminanza relativa.** Soglie: testo 4,5:1; bordi, focus e controlli 3:1.

| Primo piano | Fondo | Rapporto | Uso |
|---|---|---|---|
| testo #172B2B | sfondo crema #FAF6EF | 13,76:1 | corpo pagina |
| muted #49635E | sfondo #FAF6EF / superficie #FFFFFF | 6,04 / 6,50:1 | testi secondari |
| petrolio #103B42 | sfondo / superficie | 11,29 / 12,16:1 | titoli |
| primario #176B58 | sfondo / superficie / success-bg | 5,94 / 6,40 / 5,57:1 | link, pulsante secondario |
| bianco | primario / primario-scuro / petrolio | 6,40 / 8,85 / 12,16:1 | pulsante primario, barra demo |
| civico #1D5C9E | superficie / sfondo / civico-bg #E8F0F9 | 6,83 / 6,34 / 5,94:1 | servizi istituzionali |
| ambra #7A4B00 | ambra-bg #FFEBC2 / superficie / sfondo | 6,32 / 7,41 / 6,88:1 | "Oggi per te" |
| testo / muted | ambra-bg | 12,64 / 5,55:1 | "Oggi per te" |
| terracotta #8F3E1E | superficie / sfondo | 7,30 / 6,78:1 | accento caldo |
| danger #A12832 | superficie / danger-bg | 7,33 / 6,38:1 | pulsante danger |
| focus #0B5CA6 | sfondo / superficie / ambra-bg / civico-bg | 6,30 / 6,78 / 5,79 / 5,90:1 | anello di focus |
| bordo-forte #6B817B | superficie / sfondo | 4,16 / 3,86:1 | bordo di chip e controlli |

Su fondi scuri (petrolio, primario, civico, terracotta, ambra) il blu del focus scende a 1,0–1,8:1: dentro questi fondi l'anello diventa bianco (12,16:1 su petrolio). #168577 resta escluso dal testo normale sul crema (4,19:1). Gradienti, immagini di sfondo e stati hover non sono misurati sul DOM.

**Problemi aperti (file di altri agenti, non corretti da ui-ux-designer).**
- `src/pages/ProjectPage.tsx`: la tabella "Criteri di valutazione e dove si vedono" (`table.w-full`, 480 px) provoca scorrimento orizzontale a 320 px, e a 320 e 390 px con testo grande. Proposta: un contenitore `overflow-x-auto` con `tabIndex=0` ed etichetta, oppure righe impilate sotto `sm`.
- `src/components/ticket.tsx`: con testo grande a 320 px l'etichetta di stato esce di 11 px. Proposta minima: `flex flex-wrap` sulla riga data e testo, `min-w-[6.5rem]` al posto di `min-w-0` sul testo, `max-w-full` sull'etichetta. La modifica è stata bloccata dai permessi: serve chi possiede il file.
- Lo stesso schema "il pulsante sparisce e il focus va perso" va controllato negli altri pannelli che sostituiscono un pulsante (segnalazione, annullamento, cambio orario). Non verificato.

**Lettura vocale "Ascolta" (verifica delle 13:00, non ripetuta alle 14:14).** PASS funzionale nel browser integrato: il pulsante diventa "Ferma la lettura" con `aria-pressed="true"`. Usa `speechSynthesis` con `it-IT` e preferisce voci locali. Se il browser non supporta la sintesi, il pulsante non compare. Alcune voci possono essere elaborate da servizi remoti: va verificato prima di un pilota (vedi `IDENTITY_AND_PRIVACY.md`). Nessun input vocale. Con uno screen reader attivo le due voci possono sovrapporsi. Safari, Firefox e dispositivi mobili: NOT RUN.

**Ancora NOT RUN**: VoiceOver e altri lettori di schermo, smartphone reale, test con persone anziane, Safari e Firefox, zoom reale del browser, build di produzione (`npm run build`), spaziatura del testo (1.4.12).
Le evidenze delle 13:13 (vista unica, 11 pagine, axe solo a 390 e 1440) sono superate da questa esecuzione.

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
