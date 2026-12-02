# SaluteComune — Traccia del pitch

Versione Activity First & Citizen Driven, 2 dicembre 2026. Prototipo indipendente e non commerciale.
**Durata richiesta dagli organizzatori: da verificare in sala.** Qui ci sono una versione base da 90 secondi e una estesa da circa 3 minuti, con la demo dal vivo.

Messaggio per la giuria in una riga: **le persone propongono, altre persone partecipano, la tecnologia facilita. Suggeriamo attività, mai persone.**

## Versione base, 90 secondi

| Tempo | Cosa si dice | Cosa si mostra |
|---|---|---|
| 0:00–0:12 | **Hook.** "Al 1° gennaio 2026 in Italia una persona residente su quattro ha 65 anni o più: 14 milioni 821mila su 58 milioni 943mila (ISTAT, dati provvisori)." | Landing: "La tecnologia ci connette. Le relazioni ci fanno crescere." e i sei principi |
| 0:12–0:25 | **Problema.** Spesso le persone anziane sono trattate solo come destinatarie di servizi. Le loro passioni e competenze restano chiuse in casa, e le generazioni si incontrano poco. | — |
| 0:25–0:40 | **Idea.** SaluteComune non assegna attività e non è un social. Chi ha una passione la propone. Il motore trova uno spazio di quartiere e un orario. Gli altri scelgono se partecipare. | Le tre sezioni: Esplora, Proponi, La mia settimana |
| 0:40–1:15 | **Demo.** Giovanni, 85 anni, ex ciclista, propone "Ripariamo le biciclette insieme". Il motore riconosce Riparazione, Ciclismo e Manualità, propone la ciclofficina sabato alle 9 e mostra "4 persone compatibili, 3 libere": numeri, non nomi. Giovanni pubblica. Sara, 22 anni, la trova in "Oggi per te", una sola proposta con il perché ("Potresti imparare: riparare biciclette"), e partecipa. Paolo, meccanico, sceglie il messaggio già pronto "Posso portare del materiale". | Proponi → anteprima → "Oggi per te" di Sara con "Perché questa proposta?" → tagliando in La mia settimana |
| 1:15–1:30 | **Fiducia e chiusura.** Ogni passo richiede una conferma. Niente chat private, follower o foto. Solo spazi comunitari e solo persone adulte. Spazi, orari e suggerimenti seguono regole verificabili; l'AI cloud, se attiva, suggerisce solo interessi da confermare. "Meno tempo online. Più tempo insieme." | Come funziona: "I tuoi dati, le tue scelte" e registro con modalità "regole"; chiusura della landing "Meno tempo online. Più tempo insieme." |

## Versione estesa, circa 3 minuti

Dopo la demo base aggiungere, in quest'ordine, solo ciò che è stato verificato:

1. **Cambio di orario con consenso** (20 s). Giovanni preme "Cambia orario": il laboratorio passa al 12 dicembre e Sara e Paolo devono riconfermare. Nessuno viene spostato senza il suo consenso.
2. **Guardian** (15 s). In Proponi si scrive "quota 10 euro" o "a casa mia": la proposta non passa e il messaggio spiega perché. Le Informazioni sulla salute vengono solo da fonti istituzionali; per sintomi e farmaci si rimanda a medico o farmacista, e per le emergenze al 112.
3. **Accessibilità** (15 s). Una sola interfaccia per tutte le età (Universal Design). "Ascolta" usa solo voci installate sul dispositivo e non registra nulla; "Testo più grande" in Accessibilità; percorso completo con la sola tastiera; zoom al 200% verificato in simulazione.
4. **Evidenze** (20 s). Footer → "Il progetto": criteri di valutazione collegati alle prove e numeri delle verifiche aggiornati automaticamente; alcuni test verificano che le dichiarazioni sui dati restino vere. Benchmark di 100 casi con aspettative congelate prima dell'esecuzione: da 94/100 a 100/100 correggendo il codice, mai le aspettative. axe: 0 violazioni su 28 analisi.
5. **Visione phygital** (20 s). Locandine con QR, calendario cartaceo e iscrizione assistita. Spazi e diffusione con potenziali partner: Case della Comunità, biblioteche, Comuni, farmacie, associazioni. **Nessun accordo è attivo.**
6. **Identità** (10 s). In un pilota, SPID e CIE resterebbero in un'area separata: il motore vede solo uno pseudonimo, mai dati sanitari. Oggi non sono integrati.

## Cosa NON dire

- Nessuna promessa clinica o di efficacia sociale ("riduce la solitudine", "migliora la salute"): non c'è una misura.
- Non dire che l'AI sceglie persone, spazi o orari: suggerisce solo interessi, che la persona conferma. Se in sala l'AI risulta non attiva (Come funziona), dirlo.
- Non presentare i partner come attivi, né il servizio come comunale o del SSN.
- Nessuna stima di ricavi, ROI, utenti o probabilità di vittoria.

## Fonte del dato di apertura

ISTAT, comunicato "Indicatori demografici – Anno 2025", pubblicato il 31 marzo 2026: https://www.istat.it/comunicato-stampa/indicatori-demografici-anno-2025/

- Al 1° gennaio 2026 la popolazione residente è di 58 milioni 943mila persone (dati provvisori).
- Gli over 65 sono 14 milioni 821mila, il 25,1% del totale.

Verificato il 2 dicembre 2026.

## Stato

| Elemento | Stato |
|---|---|
| Traccia 90 s e 3 min | pronta, da provare a voce con il cronometro (NOT RUN) |
| Script della demo | `docs/DEMO_GUIDE.md` (3 minuti) e `docs/DEMO_SCRIPT.md` (dettaglio) |
| Domande della giuria | preparate a parte, non incluse nel repository pubblico |
| Backup dalla build reale | 13 schermate in `docs/demo-video/`; video NOT RUN (manca l'ffmpeg di Playwright) |
| Slide | NOT RUN: nessuna slide preparata in questo repository |
