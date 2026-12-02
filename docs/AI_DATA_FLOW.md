# SaluteComune — Flusso dei dati verso l'AI cloud

Prototipo indipendente. Stato al 2 dicembre 2026, 13:50. La fonte unica delle frasi mostrate nell'app è `src/data/transparency.ts` (oggetto `AI`); `tests/transparency.test.ts` controlla che restino vere.

## Cosa fa l'AI e cosa no

| | |
|---|---|
| **Dove** | Solo in Proponi, dopo "Prepara la proposta" |
| **Cosa fa** | Suggerisce interessi di un catalogo chiuso a partire da titolo e descrizione della proposta. Ogni suggerimento mostra la parola del testo da cui nasce |
| **Chi decide** | La persona: aggiunge un suggerimento solo con un clic su "Aggiungi" |
| **Cosa non fa mai** | Non sceglie persone, spazi o orari; non pubblica; non iscrive nessuno; non ordina i suggerimenti di Esplora |
| **Se non è attiva** | Restano le regole (dizionario di radici): la proposta funziona lo stesso, con gli stessi clic |

## Percorso di una richiesta

1. **Browser** (`src/services/semantic.ts`, l'unico punto del codice del browser che fa chiamate di rete). Invia `{ title, description }` a `POST /api/semantic` dello stesso sito, con un timeout di 9 secondi. Non invia nome, età, profilo, interessi salvati, disponibilità, quartiere o identificativi.
2. **Funzione Vercel** (`api/semantic.ts`). Controlli prima della chiamata:
   - stessa origine: `Origin` obbligatorio e uguale al sito, `Sec-Fetch-Site` se presente. È un filtro contro altri siti, non un'autenticazione: uno script può falsificare le intestazioni;
   - corpo JSON di al massimo 2 KB, titolo di al massimo 80 caratteri, descrizione di al massimo 500, validati con Zod;
   - limite indicativo di 10 richieste al minuto per IP e 30 chiamate al fornitore al minuto in totale, contate solo quando la chiamata parte davvero (in memoria, per singola istanza: non è un limite globale);
   - Guardian (`screenActivityText`): se il testo contiene soldi, temi di salute, dati personali, luoghi privati, finalità romantiche o minori, la richiesta si ferma con `rifiutato` e il fornitore non viene chiamato.
3. **Fornitore AI** (OpenAI oppure OpenRouter, scelto con `AI_PROVIDER`; modello indicato in `AI_MODEL`). Con OpenRouter la richiesta passa da OpenRouter al fornitore del modello scelto, quindi i servizi coinvolti sono due; la funzione chiede `data_collection: deny` (esclude i fornitori che conservano le richieste o le usano per addestrare i modelli) e `require_parameters: true` (esclude quelli che ignorerebbero lo schema). Riceve il testo della proposta e il catalogo degli interessi (codici ed etichette). Istruzioni: scegliere solo codici del catalogo, citare la parola esatta del testo, non dedurre salute, età, emozioni o caratteristiche personali. Timeout di 8 secondi.
4. **Funzione Vercel, controlli dopo la risposta:**
   - schema Zod;
   - solo codici presenti nel catalogo;
   - la parola citata deve comparire nel testo;
   - Guardian anche sulla parola;
   - al massimo 5 suggerimenti.

   La risposta grezza del fornitore non viene mai restituita.
5. **Browser.** Mostra i suggerimenti con l'etichetta "AI cloud · modello … · da confermare", escluso ciò che le regole avevano già riconosciuto. Il registro delle operazioni annota modulo, azione, esito e modalità "ai-cloud", mai i testi.

## Conservazione

- L'app non salva né il testo inviato né la risposta. La funzione scrive nei log solo codici di stato.
- Il fornitore AI tratta le richieste secondo le proprie condizioni. **Non le abbiamo verificate** (con OpenRouter, `data_collection: deny` è una richiesta che il servizio applica nel instradamento, non una garanzia verificata da noi): non dichiariamo residenza dei dati in Europa né assenza di conservazione.
- Le chiavi stanno solo nelle variabili d'ambiente di Vercel (`AI_ENABLED`, `AI_PROVIDER`, `OPENAI_API_KEY` oppure `OPENROUTER_API_KEY`, `AI_MODEL`), mai nel browser né nel repository. Un test fallisce se una chiave compare nel codice del browser.

## Stato reale

- `GET /api/semantic` restituisce `{ available, provider, model }`. Come funziona e Il progetto mostrano questo stato.
- In sviluppo locale (`npm run dev`) la funzione non esiste: l'AI risulta non attiva e restano le regole.
- **Verificato:** controlli e ripiego, con risposte del fornitore simulate in `tests/semantic.test.ts`.
- **NOT RUN:** una chiamata reale al fornitore. Dipende dalla chiave configurata su Vercel dal team.

## Limiti

- Il Guardian è a regole: riduce i casi evidenti, non garantisce di fermare ogni formulazione.
- Chi usa il sito pubblico può scrivere testi reali. L'app chiede dati sintetici, ma non può impedirlo del tutto. Il Guardian blocca email, telefoni e temi di salute prima dell'invio.
- Il limite di frequenza è per istanza. Il vero tetto di spesa è il budget impostato nell'account del fornitore AI. In un pilota servirebbe un limite globale e un'autenticazione.
