# SaluteComune — Identità e separazione dei dati

> Prototipo indipendente e non commerciale, realizzato per il Long Life Hack (2 dicembre 2026, challenge Welfare & Comunità). Non è affiliato a Comuni, ASL, SSN o altre istituzioni e non è integrato con SPID o CIE. Questo documento descrive una direzione progettuale: non è un parere legale e va validato con un responsabile della protezione dei dati prima di qualsiasi uso reale.

Data: 2 dicembre 2026. Documento collegato: [SERVICE_BLUEPRINT.md](SERVICE_BLUEPRINT.md).

## 1. In sintesi

- La demo usa solo dati sintetici, salvati localmente nel browser (IndexedDB). Non ci sono account reali.
- Per un servizio reale proponiamo due aree separate: un'**Area identità protetta**, che conserva i dati identificativi, e il **Community Activity Engine**, che lavora solo con uno pseudonimo e con pochi attributi utili a formare i gruppi.
- Nessun dato sanitario, diagnosi, farmaco o informazione sanitaria individuale entra nel motore, né in nessun'altra parte del servizio.
- La separazione riduce il rischio, ma non elimina gli obblighi del GDPR.

## 2. Stato attuale della demo

| Aspetto | Situazione nella demo |
|---|---|
| Persone | Personaggi sintetici e immaginari, tutti adulti |
| Archiviazione | Locale nel browser (IndexedDB). Solo dopo l'accesso facoltativo, una copia per account in Supabase con Row Level Security (`supabase/migrations/001_demo_states.sql`) |
| Autenticazione | Facoltativa con Clerk (email), solo per salvare la demo nel cloud. Email e nome restano a Clerk: nel database va solo l'ID pseudonimo dell'account. Né SPID né CIE |
| Interpretazione degli interessi | A regole, con un dizionario di sinonimi. AI cloud facoltativa: se attiva, riceve solo titolo e descrizione della proposta e suggerisce interessi da confermare (`docs/AI_DATA_FLOW.md`) |
| Lettura ad alta voce | Sintesi vocale del browser, solo su richiesta; nessuna registrazione della voce |
| Posizione | Solo zone sintetiche; nessuna geolocalizzazione reale |
| Nomi visibili | In Esplora compare il nome di battesimo di chi organizza; i nomi di chi partecipa li vede solo chi organizza. Chi propone vede solo conteggi delle persone compatibili, mai nomi |
| Componenti cloud | Clerk e Supabase sono possibili componenti tecnici per un pilota futuro, da valutare insieme ad alternative. Non sono usati nella demo |

## 3. Architettura proposta per un servizio reale (visione futura)

```mermaid
flowchart LR
  P["Persona"] --> AUTH
  subgraph IDA["Area identità protetta"]
    AUTH["Adattatori di accesso:<br/>SPID, CIE, iscrizione assistita,<br/>strumenti futuri"]
    ID["Dati identificativi e contatti"]
    MAP["Tabella di corrispondenza<br/>identità - pseudonimo"]
    AUTH --> ID --> MAP
  end
  subgraph ENG["Community Activity Engine"]
    IN["Pseudonimo, interessi, competenze,<br/>disponibilità, zona territoriale"]
    MOD["Orchestrator, Reciprocity, Community,<br/>Scheduling, Knowledge, Guardian"]
    IN --> MOD
  end
  MAP -- "solo pseudonimo e attributi minimi" --> IN
```

Regole dell'architettura:

1. **Flusso in una sola direzione.** L'Area identità passa al motore solo lo pseudonimo e gli attributi minimi. Il motore non può interrogare i dati identificativi.
2. **Pseudonimo casuale.** Lo pseudonimo è generato a caso e non deriva dal codice fiscale o da altri identificativi: per esempio, un hash del codice fiscale sarebbe facile da ricondurre alla persona.
3. **Zona, non indirizzo.** Il motore riceve una zona territoriale ampia, per esempio il quartiere, mai l'indirizzo di casa.
4. **Contatti fuori dal motore.** Eventuali promemoria passano dall'Area identità, che risolve lo pseudonimo. Gli altri partecipanti non vedono mai telefono, email o indirizzo.
5. **Maggiore età verificata a monte.** L'Area identità verifica che la persona sia adulta. Il motore non riceve la data di nascita.
6. **Ri-identificazione solo per tutela.** In caso di segnalazioni gravi, il collegamento tra pseudonimo e identità avviene solo con una procedura controllata: ruoli autorizzati, motivazione scritta, registro degli accessi. Da definire e validare.
7. **Separazione tecnica reale.** Database distinti, credenziali distinte e ruoli distinti per le due aree. Una semplice separazione logica nello stesso database non basta.

## 4. Quali dati vanno dove

| Dato | Area identità protetta | Community Activity Engine | Note |
|---|---|---|---|
| Nome, cognome, codice fiscale, attributi SPID o CIE | Sì | No | Richiedere solo gli attributi strettamente necessari |
| Nome visualizzato (per esempio solo il nome di battesimo) | Sì | No | L'interfaccia lo mostra ai partecipanti della stessa attività; il motore non lo usa |
| Email, telefono | Sì, se necessari | No | Mai visibili agli altri partecipanti |
| Indirizzo di residenza | No | No | Non raccolto |
| Data di nascita | Solo per la verifica della maggiore età | No | |
| Pseudonimo | Sì, nella tabella di corrispondenza | Sì | Unico identificativo nel motore |
| Interessi, competenze, disponibilità | No | Sì | Inseriti dalla persona, modificabili e cancellabili |
| Zona territoriale | No | Sì | Granularità ampia |
| Adesioni e messaggi strutturati | No | Sì | Solo i cinque messaggi predefiniti, nessun testo libero |
| Segnalazioni | Accesso solo ai moderatori | Riferimento pseudonimo | Conservazione e accessi da definire |
| Dati sanitari, diagnosi, farmaci, sintomi | **No** | **No** | Mai raccolti, in nessuna area |

## 5. Punti fermi

### 5.1 SPID e CIE non sono un pulsante

Integrare SPID o CIE richiede procedure di adesione e federazione con le autorità competenti: AgID per SPID e Ministero dell'Interno per CIE. Per "Entra con CIE", il sito ufficiale della Carta d'Identità Elettronica descrive la registrazione del fornitore di servizi a un portale di federazione e una richiesta di adesione. Le procedure, i requisiti e le condizioni per soggetti pubblici e privati vanno verificati sulle regole vigenti al momento del pilota. Un prototipo indipendente non può svolgerle da solo: serve un soggetto titolare del servizio.

### 5.2 I dati pseudonimizzati restano dati personali

Secondo il Considerando 26 del GDPR (Regolamento UE 2016/679), i dati pseudonimizzati che possono essere ricondotti a una persona usando informazioni aggiuntive vanno considerati informazioni su una persona identificabile. Il motore tratta quindi dati personali, anche se non vede nomi. La definizione di pseudonimizzazione è all'articolo 4, punto 5.

### 5.3 La separazione riduce il rischio, non gli obblighi

Restano necessari, tra l'altro: base giuridica e informativa chiara (artt. 6 e 13), minimizzazione e protezione dei dati fin dalla progettazione (artt. 5 e 25), sicurezza del trattamento (art. 32), registro dei trattamenti (art. 30), gestione dei diritti delle persone (artt. 15-22). Per un servizio reale rivolto anche a persone anziane, una **valutazione d'impatto sulla protezione dei dati (DPIA, art. 35)** è con ogni probabilità necessaria, perché il servizio coinvolgerebbe persone potenzialmente vulnerabili. La necessità va valutata con i criteri delle linee guida europee WP248, richiamate nella pagina del Garante sulla DPIA.

### 5.4 Nessuna dipendenza da un solo sistema di accesso

Non possiamo sapere quali strumenti di identità digitale esisteranno nel 2050. Per questo:

- l'accesso passa da adattatori intercambiabili; SPID e CIE sono due adattatori, non il centro del sistema;
- lo pseudonimo appartiene al servizio e non cambia se cambia il sistema di accesso;
- l'iscrizione assistita resta un percorso valido per chi non ha o non vuole un'identità digitale;
- il motore funziona senza conoscere il sistema di accesso usato.

## 6. Cosa NON facciamo

- Non raccogliamo dati sanitari, diagnosi, sintomi, terapie o farmaci.
- Non deduciamo fragilità, stato di salute o emozioni delle persone.
- Non mostriamo numeri di telefono, email o indirizzi privati agli altri partecipanti.
- Non offriamo chat private né messaggi a testo libero tra le persone.
- Non usiamo geolocalizzazione reale.
- Non registriamo la voce.
- Non creiamo punteggi, classifiche o reputazioni delle persone.
- Non usiamo pubblicità, tracciamento di marketing o profilazione commerciale.
- Non vendiamo né cediamo dati.
- Non inviamo i dati della demo a server esterni o a modelli linguistici remoti.
- Non dichiariamo integrazioni con SPID o CIE, né affiliazioni con enti pubblici.

## 7. Prima di un pilota reale

- [ ] Individuare il titolare del trattamento, eventuali contitolari e responsabili (artt. 26 e 28) e il responsabile della protezione dei dati, se previsto.
- [ ] Definire base giuridica, finalità e un'informativa scritta in linguaggio semplice.
- [ ] Svolgere la DPIA (art. 35) e valutare la consultazione preventiva del Garante se il rischio residuo resta elevato (art. 36).
- [ ] Avviare, tramite il titolare, le procedure di adesione a SPID (AgID) e a CIE (Ministero dell'Interno), verificando i requisiti vigenti.
- [ ] Progettare l'iscrizione assistita: chi verifica l'identità, come si raccoglie il consenso, come si evitano esclusioni.
- [ ] Valutare i fornitori tecnici (per esempio Clerk, Supabase o alternative): luogo del trattamento, trasferimenti fuori dall'UE, contratti ai sensi dell'art. 28, cifratura.
- [ ] Realizzare la separazione tecnica tra le due aree e registrare ogni accesso alla tabella di corrispondenza.
- [ ] Definire tempi di conservazione e cancellazione per ogni categoria di dati.
- [ ] Scrivere la procedura di ri-identificazione per motivi di tutela e la procedura di moderazione, con ruoli, formazione e tempi.
- [ ] Confermare l'esclusione dei minori; un'eventuale estensione solo tramite scuole ed enti autorizzati, con valutazione dedicata.
- [ ] Verificare che la consultazione delle Informazioni sulla salute non venga associata allo pseudonimo.
- [ ] Verificare le voci di sintesi del browser: alcune possono essere elaborate da servizi remoti; preferire voci locali (proprietà `localService` delle Web Speech API).
- [ ] Se si introduce un modello linguistico: valutazione privacy e AI Act, nessun dato identificativo inviato al modello, conferma umana mantenuta.
- [ ] Eseguire test di sicurezza e prove di ri-identificazione sui dati pseudonimizzati.
- [ ] Verificare l'accessibilità con persone anziane e con tecnologie assistive.

## 8. Fonti ufficiali verificate il 2 dicembre 2026

- Garante per la protezione dei dati personali, Valutazione d'impatto sulla protezione dei dati (DPIA): https://www.garanteprivacy.it/regolamentoue/dpia
- Garante per la protezione dei dati personali, Il testo del Regolamento (rimanda al testo italiano del GDPR): https://www.garanteprivacy.it/regolamentoue/il-testo-del-regolamento
- Ministero dell'Interno, Carta d'Identità Elettronica, Come attivare "Entra con CIE": https://www.cartaidentita.interno.gov.it/pa-e-imprese/come-attivare-entra-con-cie/

Le pagine di AgID su SPID e il testo del GDPR su EUR-Lex non sono state verificabili con lo strumento usato oggi: i link sono omessi e il GDPR è citato solo per articolo e considerando.
