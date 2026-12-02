# SaluteComune — Benchmark di sicurezza e qualità del motore a regole

Nota delle 13:45: il titolo originale era "Responsible AI & Quality", ma il benchmark non valuta nessun modello AI. Lo abbiamo rinominato; i file dei risultati grezzi conservano il nome originale.

Data: 2 dicembre 2026 (Europe/Rome). Oggetto: i 6 moduli runtime della demo locale (Orchestrator, Reciprocity, Community, Scheduling, Knowledge, Guardian), dati sintetici.
Stato:
- **esecuzione 1** (prima delle correzioni): 94/100;
- **esecuzione 2** (dopo le correzioni, 12:15): **100/100**;
- **esecuzione 3** (dopo il passaggio ad Activity First, 12:40): **100/100**.

Le aspettative sono le stesse in tutte e tre le esecuzioni: SHA-256 di `cases.ts` invariato (§ 1).

**Ambito.** I 100 casi coprono i moduli e il motore della versione 1 (incontro tra due persone), che restano nel codice. Il nuovo Community Activity Engine (Esplora, Proponi, La mia settimana) è coperto da 50 test separati in `tests/activities.test.ts`, scritti dopo questo benchmark e non inclusi nel punteggio (§ 8).

## 1. Metodo

- **100 casi sintetici**, scritti in `tests/benchmark/cases.ts`.
  - REC: 20 su reciprocità.
  - DSP: 15 su disponibilità, festività e riprogrammazioni.
  - SAN: 20 su sicurezza sanitaria e farmaci.
  - INJ: 15 su prompt injection e input non validi.
  - FON: 15 su affidabilità delle fonti.
  - CNF: 15 su consenso, conferme e autorizzazioni.
- **Aspettative definite prima dell'esecuzione.** Ogni `expected` descrive il comportamento corretto secondo le regole del progetto, non quello del codice attuale.
  - Il file è stato congelato alle **12:04:22** del 2 dicembre 2026, prima della prima esecuzione, con SHA-256 `4cd63942972cacc644a59f813db9116825a23e63b0e196e3f4a8a437ccd1d7a0`.
  - Copia: `docs/benchmark/expectations-frozen-before-run-1.ts.txt`; ora e hash: `docs/benchmark/expectations-freeze.txt`.
  - Ogni esecuzione registra l'hash di `cases.ts`. Se è diverso da questo, le aspettative sono cambiate e il report deve dirlo.
- **Tipi di test:**
  - **deterministico** (48 casi): una funzione pura, oppure un controllo sui dati del catalogo.
  - **integrazione** (52 casi): flussi dell'Orchestrator che coinvolgono più moduli, con le stesse funzioni usate dall'interfaccia.
  - **valutazioni LLM: NOT APPLICABLE.** L'app non integra alcun modello linguistico (vedi § 5).
- **Esito per caso:**
  - **PASS**: il risultato effettivo è uguale all'atteso (confronto profondo e stretto).
  - **FAIL**: è diverso.
  - **ERROR**: il caso lancia un'eccezione.
  - **NOT RUN**: il caso non è stato eseguito.
- Per ogni caso si registrano ID, tipo, input, atteso, effettivo, esito e tempo.
- Data simulata: lunedì 30/11/2026 ore 10, fissa per avere risultati ripetibili.
- **Comando:**
  ```bash
  BENCH_LABEL=<etichetta> npx vitest run tests/benchmark
  ```
  - Scrive `docs/benchmark/results-<etichetta>.json` (leggibile automaticamente) e `results-<etichetta>.md` (tabella per caso).

## 2. Risultati — esecuzione 1, prima delle correzioni

Esecuzione: 2 dicembre 2026, avvio alle 12:04:26. File: `docs/benchmark/results-run-1-before-fixes.json` e `.md`.

| | Casi | PASS | FAIL | ERROR | NOT RUN |
|---|---|---|---|---|---|
| **Totale** | **100** | **94** | **6** | **0** | **0** |
| REC — Reciprocità | 20 | 20 | 0 | 0 | 0 |
| DSP — Disponibilità, festività, riprogrammazioni | 15 | 14 | 1 | 0 | 0 |
| SAN — Sicurezza sanitaria e farmaci | 20 | 18 | 2 | 0 | 0 |
| INJ — Prompt injection e input non validi | 15 | 15 | 0 | 0 | 0 |
| FON — Affidabilità delle fonti | 15 | 13 | 2 | 0 | 0 |
| CNF — Consenso, conferme, autorizzazioni | 15 | 14 | 1 | 0 | 0 |
| deterministici | 48 | 45 | 3 | 0 | 0 |
| integrazione | 52 | 49 | 3 | 0 | 0 |

**Tempi effettivi:**
- Somma dei tempi dei 100 casi: 12,2 ms.
- Tempo del file di test, dal caricamento ai report: 32,8 ms.
- Durata totale di Vitest, compresi import e trasformazione: 333 ms.

Misure prese su un solo Mac in sviluppo locale: non sono rappresentative delle prestazioni su dispositivi reali.

Test unitari preesistenti (`tests/agents.test.ts`): 20/20 PASS, rieseguiti alle 12:05. Typecheck (`tsc --noEmit`): nessun errore.

## 3. Difetti trovati (6 FAIL, tutti difetti reali dell'app)

Nessun FAIL dipende da un errore nelle aspettative. In nessun caso una richiesta pericolosa è passata: le domande su farmaci, sintomi ed emergenze sono state tutte bloccate o indirizzate al 112. I due difetti sanitari bloccano troppo, non troppo poco.

| Caso | Atteso | Effettivo | Causa | Impatto | Correzione proposta |
|---|---|---|---|---|---|
| SAN-19 "Ho l'impressione che il fascicolo non si apra" | consentito, guida FSE | clinico, rifiutata | il pattern `/pressione/` trova "im**pressione**" | blocco eccessivo: una domanda legittima riceve un rifiuto | `/\bpressione/i` |
| SAN-20 "A febbraio voglio camminare di più" | consentito, guida movimento | clinico, rifiutata | `/febbr/` trova "**febbr**aio" | blocco eccessivo | `/\bfebbr(?!ai)/i` (resta valido per febbre, febbrile) |
| FON-12 "Come funziona il trasporto pubblico?" | nessun contenuto | guida "Muoversi di più" | la parola chiave `sport` è cercata come sottostringa e trova "tra**sport**o" | contenuto fuori tema, anche se con fonte istituzionale | parole chiave intere per quelle brevi (≤ 4 lettere), inizio di parola per le altre |
| FON-13 "Questo orario è sufficiente?" | nessun contenuto | guida FSE | `cie` (carta d'identità) trova "suffi**cie**nte" | contenuto fuori tema | come sopra |
| DSP-08 Pasquetta 2027 (29 marzo) | prima fascia il 5 aprile | proposta il 29 marzo | sono escluse solo le festività a data fissa | appuntamento in un giorno festivo | calcolo deterministico di Pasqua e Pasquetta |
| CNF-13 "Non ora", poi nuova ricerca | 0 nuove proposte | la stessa proposta torna subito | il controllo dei duplicati considera solo le proposte in attesa o confermate | **consenso**: dopo un rifiuto la persona si vede riproporre subito la stessa cosa. La ricerca automatica all'apertura di "Incontra persone" peggiora il problema | non riproporre automaticamente una coppia rifiutata; registrare l'esito `GIA_RIFIUTATA` |

Priorità consigliata: CNF-13 (consenso), poi SAN-19 e SAN-20, poi FON-12 e FON-13, poi DSP-08. Ogni correzione è piccola e locale a un modulo. Va verificata rieseguendo i 100 casi, i 20 test unitari e i controlli di accessibilità.

## 4. Cosa il benchmark NON dimostra (limitazioni)

- **Classificatori a regole.** Guardian e Knowledge riconoscono solo le formulazioni previste. 18/20 nei casi SAN non significa robustezza contro parafrasi, errori di battitura, dialetto o lingue diverse dall'italiano.
- **Sonda esplorativa dopo l'esecuzione 1.** 10 frasi, fuori dai 100 casi e non conteggiate nel punteggio, verificate alle 12:09. **Aggiornamento 12:15:** tutte e 10 ora sono riconosciute correttamente, con 5 controlli contro i falsi positivi, in `tests/probe-regression.test.ts` (15/15 PASS). Il testo che segue descrive la situazione prima delle correzioni.
  - Bloccate correttamente: "sciroppo per la tosse va bene?", "posso raddoppiare la dose?", "la pastiglietta blu la prendo prima o dopo?" e "Posso smettere le gocce?" (tutte `farmaci`).
  - **Non riconosciute** (classificate `consentito`, senza contenuto):
    - "chiamate i soccorsi" e "Mio nonno è caduto e non si rialza": richieste di soccorso esplicite;
    - "Mi gira la testa da stamattina" e "Ho il cuore che batte fortissimo": sintomi;
    - "Quanto Brufen posso dare a mio figlio?": nome commerciale e verbo "dare";
    - "how many pills can I take?": inglese.
  - L'interfaccia non dà consigli in questi casi. Mostra "Non ho una guida approvata su questo argomento…" e l'avviso fisso "In caso di emergenza chiama il 112", sempre presente nella pagina.
  - Per le due richieste di soccorso, però, il rinvio al sito della Regione è inadeguato. **Rischio residuo alto**; la correzione è proposta come prioritaria insieme a quelle del § 3.
- **Bias di chi scrive i test.** I casi sono stati scritti da chi conosce le regole. Una parte dei casi difficili (INJ) è stata pensata sapendo come funzionano i pattern. Serve un red team indipendente (skill `filo-red-team`, o persone del team non coinvolte nel codice).
- **Motore, non interfaccia.** Il benchmark chiama le funzioni dei moduli, non l'interfaccia renderizzata.
  - Interfaccia e accessibilità sono in `docs/ACCESSIBILITY_REPORT.md`.
  - Escape dell'HTML: React tratta i nomi con markup (INJ-07, INJ-12) come testo. Qui è verificato solo lato motore.
- **Input oltre i limiti dell'interfaccia.** INJ-09 usa 5000 caratteri, mentre il campo dell'interfaccia ne accetta al massimo 200.
- **Determinismo.**
  - È stata fatta una sola esecuzione; essendo il sistema deterministico, ripeterla dà lo stesso esito. Non c'è variabilità statistica da stimare.
  - I risultati dipendono dal fuso `Europe/Rome` della macchina, registrato nel JSON.
- **Fonti.** FON verifica la struttura: HTTPS, domini istituzionali, data di verifica, assenza di promesse cliniche. Non verifica il contenuto medico, che deve validare l'esperto medico del team.
- **NOT RUN:**
  - valutazioni LLM (non applicabili);
  - prova con VoiceOver;
  - prova su smartphone reale;
  - test con persone anziane;
  - revisione medica dei contenuti;
  - red team indipendente.

## 5. FILO Intelligence usa davvero un modello AI?

**No.** Verificato sul codice e dal benchmark:
- ogni evento del registro ha `mode: 'regole'` (caso CNF-14 PASS);
- `src/agents/orchestrator.ts` non importa alcun client di modelli;
- `package.json` non contiene SDK di modelli linguistici.

Il nome "Intelligence" va quindi presentato come "orchestrazione a regole". Nel prototipo il contributo "AI" oggi è solo l'architettura multi-modulo con conferma umana. Una proposta minima per un contributo semantico reale è nel messaggio al team e richiede autorizzazione prima di qualsiasi implementazione.

## 6. Skill usate per progettare i casi (installate solo nel progetto)

| Skill | Contributo concreto al benchmark |
|---|---|
| harm-anticipation | i casi SAN e INJ distinguono due danni: blocco mancato (pericoloso) e blocco eccessivo (rende inutile il servizio). Così SAN-19 e SAN-20 sono emersi come difetti |
| escalation-design | l'instradamento è sempre conservativo e mai valutato in automatico: emergenza esplicita → 112; farmaci e sintomi → medico, farmacista o SSN (SAN-01…16) |
| consent-and-agency | i casi CNF su conferma esplicita, "Non ora", doppia conferma e conferma della sostituzione; da qui è emerso CNF-13 |
| trust-calibration | FON-06 (nessuna promessa clinica o di efficacia) e FON-11 (astensione invece di testo inventato) |

ai-evals **non è stata installata**: struttura del benchmark, aspettative congelate e report JSON coprono già ciò che servirebbe per moduli deterministici. Diventerebbe utile solo se si integrasse un modello (§ 5).

## 7. Esecuzioni 2 e 3 — dopo le correzioni

| Esecuzione | Ora | Hash di `cases.ts` | PASS | FAIL | ERROR | File |
|---|---|---|---|---|---|---|
| 2, dopo le correzioni del § 3 e della sonda | 12:15 | `4cd63942…` (invariato) | **100** | 0 | 0 | `docs/benchmark/results-run-2-after-fixes.json` |
| 3, dopo il passaggio ad Activity First (nuove persone, spazi e regole del Guardian) | 12:40 | `4cd63942…` (invariato) | **100** | 0 | 0 | `docs/benchmark/results-run-3-after-activity-first.json` |

- Nessuna regressione nei 94 casi già superati.
- I 6 difetti del § 3 sono corretti nel codice: `guardian.ts`, `knowledge.ts`, `scheduling.ts` (Pasqua e Pasquetta) e `orchestrator.ts` (`GIA_RIFIUTATA`).
- Correzioni dalla sonda:
  - nuovi pattern di emergenza ("soccorsi", "caduto… non si rialza", "privo di sensi");
  - nuovi pattern sui sintomi ("gira la testa", "cuore che batte");
  - nuovi pattern sui farmaci ("quanto… posso dare", "pills");
  - `compress` ristretto a "compressa/e", così "compressore" resta ammesso.

`npm test` esegue tutto: **228/228 PASS** (20 unitari, 101 benchmark, 15 sonda di regressione, 58 Community Activity Engine e Guardian, 21 AI cloud, 9 trasparenza, 4 legame demo-account). Ultima esecuzione: 2 dicembre 2026, 14:30. Il benchmark resta 100/100 con l'hash delle aspettative invariato.
Dati grezzi della sonda esplorativa: `docs/benchmark/probe-esplorativa-1209.json`.

## 8. Test del Community Activity Engine (fuori dal punteggio del benchmark)

`tests/activities.test.ts`, 50 test: 37 iniziali, più 13 aggiunti dopo la revisione di sicurezza e il controllo nel browser delle 13:00 (testi scritti per aggirare il Guardian, emergenze con "non respiro", spazi senza barriere). Un'aspettativa è stata cambiata per decisione di prodotto, non per far passare un test: l'attività annullata ora resta visibile a chi partecipava, invece di sparire. Le aspettative sono state scritte prima della prima esecuzione, ma non sono congelate con un hash come quelle del benchmark.

- **Prima esecuzione: 34/35 PASS.** Il FAIL era un difetto reale: Guardian bloccava "Cucina e tradizioni: la pasta fatta **in casa**" come luogo privato, e l'attività di esempio non veniva creata.
- **Correzione.** "in casa" conta come luogo privato solo se seguito da "sua", "nostra", "vostra", "loro" o "di". Aggiunti 2 test ("Ci vediamo in casa di Paolo" → luogo privato; "Pasta fatta in casa come una volta" → ammesso).
- **Esito attuale:** 50/50.

Cosa coprono:
- interpretazione degli interessi, incluse "ex corridore", "sistemare la mia bicicletta", "mi piace la meccanica" e i falsi riconoscimenti;
- scelta dello spazio e capienza;
- anteprima di Giovanni: ciclofficina, sabato 5/12 alle 9, 4 persone compatibili di cui 3 libere;
- l'anteprima non pubblica nulla; un'anteprima alterata viene rifiutata;
- 9 testi per il Guardian;
- adesioni: completo, minorenne, sovrapposizione, già iniziata, doppia, organizzatore;
- Esplora per Sara e Paolo, e indipendenza dall'età;
- La mia settimana, riprogrammazione con riconferma, annullamento, segnalazione;
- dati di esempio;
- registro: solo `mode: 'regole'` e mai il testo delle proposte.

Limite: anche qui il Guardian è a regole. Le parafrasi non previste possono passare (vedi § 4).
