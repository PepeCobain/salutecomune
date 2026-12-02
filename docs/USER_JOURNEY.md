# SaluteComune — Percorso utente "Activity First, Citizen Driven"

Versione del 2 dicembre 2026, ore 12:20, scritta prima di modificare il codice; verificata nel browser alle 12:35. Persone, luoghi e attività sono sintetici.

## Principio

Le persone propongono, altre persone aderiscono, la tecnologia facilita. Il sistema non decide cosa deve fare nessuno: suggerisce attività, mai persone. La reciprocità non è obbligatoria: è una conseguenza della partecipazione.

## Navigazione

| Prima | Dopo | Scopo, una sola azione principale per pagina |
|---|---|---|
| Incontra persone | **Esplora** | scoprire iniziative vicine e aderire |
| — | **Proponi** | trasformare una passione in un'attività condivisa |
| I miei appuntamenti | **La mia settimana** | partecipare, cambiare orario, avvisare |
| Condividi ciò che sai | I miei interessi (secondaria) | interessi, cosa so fare, disponibilità |
| Informazioni sulla salute, Come funziona, Accessibilità | invariate | — |

Barra in basso su mobile: Inizio · Esplora · Proponi · Settimana · Salute.

## Scenario dimostrativo (circa 3 minuti)

1. **Giovanni, 85 anni, ex ciclista**, sceglie "Proponi". Scrive: "Ripariamo le biciclette insieme. Vorrei organizzare un laboratorio per recuperare vecchie biciclette con gli attrezzi giusti, condividere quello che so e imparare dagli altri."
2. Il motore riconosce gli interessi Riparazione, Ciclismo e Manualità con un dizionario di regole. Giovanni li vede e può correggerli.
3. Il motore propone:
   - uno **spazio comunitario** adatto e accessibile, con capienza sufficiente: la ciclofficina di quartiere;
   - un **orario** compatibile con Giovanni, con l'apertura dello spazio e con il maggior numero di persone con interessi compatibili.
   - Mostra solo dei conteggi ("4 persone con interessi compatibili, 3 libere in questo orario"), mai i nomi.
4. Giovanni preme **"Pubblica la proposta"**: nulla viene pubblicato senza conferma.
5. **Sara, 22 anni, studentessa**, apre "Esplora". Il laboratorio è in cima ai suggerimenti, con il perché: "Ti interessa: Ciclismo" e "Potresti imparare: Riparare biciclette". Preme "Partecipo", poi conferma.
6. **Paolo, 45 anni, meccanico**, aderisce ("Puoi dare una mano con: Riparare biciclette") e invia la comunicazione strutturata "Posso portare del materiale".
7. Giovanni apre **"La mia settimana"** e vede:
   - il laboratorio, con 2 partecipanti;
   - il messaggio strutturato di Paolo.
8. Giovanni **cambia orario**. I partecipanti devono riconfermare: nessuno viene spostato senza il suo consenso.
9. In ogni scheda: **"Ascolta"** (lettura vocale su richiesta) e **"Segnala un problema"** (moderazione umana).

Esempi già presenti nel quartiere dimostrativo: laboratorio di poesia, cucina e tradizioni, orto di quartiere, passeggiata nella storia del quartiere.

## Regole del motore (Community Activity Engine, sei moduli invariati)

| Modulo | Responsabilità nel nuovo percorso |
|---|---|
| Orchestrator | coordina proposta, adesione, riprogrammazione e segnalazione; registra ogni passaggio |
| Reciprocity | competenze complementari facoltative tra persona e attività: "puoi dare una mano", "potresti imparare" |
| Community | interpreta gli interessi a regole; suggerisce attività per interessi condivisi; sceglie lo spazio tra quelli comunitari senza barriere, con posti e orari di apertura, per adeguatezza e quartiere |
| Scheduling | orari comuni tra organizzatore, partecipanti e apertura dello spazio; festività escluse; nessuna sovrapposizione |
| Knowledge | invariato: informazioni sanitarie solo da fonti istituzionali |
| Guardian | blocca nelle proposte: richieste di denaro, contenuti sanitari o commerciali, dati personali, luoghi privati, appuntamenti romantici, minori. Controlla capienza, maggiore età e sovrapposizioni. Mai adesioni automatiche |

L'ordinamento usa solo interessi condivisi, competenze complementari e data. Mai età, genere, aspetto, religione o stato di salute: c'è un test apposito.

## Sicurezza (safeguarding) e privacy nel prototipo

- Niente follower, like, classifiche, foto o chat private. Le comunicazioni sono strutturate: Partecipo · Non posso partecipare · Propongo un altro orario · Posso portare del materiale · Vorrei chiedere informazioni all'organizzatore.
- Solo spazi comunitari verificati, nessun indirizzo privato. Solo persone adulte. Nessuna richiesta di denaro.
- Segnalazione con motivo, più l'opzione "non mostrarmi più le sue attività". La segnalazione resta "in attesa di moderazione umana": nella demo non c'è un moderatore reale.
- Solo dati sintetici, salvati nel browser. Nessun dato sanitario nel motore.

## Implementato, dimostrativo, futuro

| Implementato nel prototipo | Dimostrativo | Visione futura |
|---|---|---|
| proposta, interpretazione a regole, spazio e orario, adesione con conferma, settimana, riprogrammazione con riconferma, messaggi strutturati, segnalazione, lettura vocale, regole del Guardian | profili, spazi e attività sintetici; moderazione senza moderatori; "Compila con l'esempio" | interpretazione semantica con modello AI; SPID e CIE; moderazione reale; QR e locandine; calendario cartaceo; iscrizione assistita; partner territoriali (nessuno è attivo) |
