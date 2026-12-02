# SaluteComune — Service blueprint phygital

> Prototipo indipendente e non commerciale, realizzato per il Long Life Hack (2 dicembre 2026, challenge Welfare & Comunità). Non è affiliato a Comuni, ASL, SSN o altre istituzioni. Persone, attività e spazi citati sono sintetici. Le categorie di partner indicate sono ipotesi di lavoro: oggi non esiste alcun accordo.

Data: 2 dicembre 2026. Direzione di prodotto decisa dal team: **Activity First, Citizen Driven**.
Documento collegato: [IDENTITY_AND_PRIVACY.md](IDENTITY_AND_PRIVACY.md).

## 1. Scopo e legenda

Il blueprint collega ciò che la persona fa, i punti di contatto fisici e digitali e il lavoro, visibile e non visibile, che serve per farli funzionare. Indica anche cosa esiste davvero nella demo di oggi.

| Etichetta | Significato |
|---|---|
| **[P] Implementato nel prototipo** | Funziona nella demo di oggi, con dati sintetici. |
| **[D] Dimostrativo** | Visibile nella demo, ma senza il processo reale che lo sosterrebbe, oppure da verificare sul build finale. |
| **[F] Visione futura** | Non presente. Da progettare e validare con le persone e con gli enti interessati. |

## 2. Principi

- Le persone propongono attività; altre persone adulte aderiscono per scelta. Nel prototipo partecipano solo personaggi adulti.
- La tecnologia aiuta a formare gruppi attorno alle attività, negli spazi di comunità che esistono già.
- SaluteComune **non** è un social network, **non** è un servizio di incontri e **non** assegna attività alle persone anziane.
- Niente follower, "mi piace", classifiche, foto pubbliche o chat private.
- La comunicazione è strutturata. I messaggi possibili sono cinque: *Partecipo*, *Non posso partecipare*, *Propongo un altro orario*, *Posso portare del materiale*, *Vorrei chiedere informazioni all'organizzatore*.
- Il motore propone e le persone confermano sempre.
- Nessuna funzione clinica: niente diagnosi, triage o indicazioni su farmaci.

## 3. Scenario sintetico di riferimento

Giovanni, 85 anni, è un personaggio immaginario ed ex ciclista. Propone l'attività "Ripariamo le biciclette insieme". Il motore suggerisce uno spazio di comunità del catalogo sintetico, verifica capienza, accessibilità e orari di apertura e propone un orario. Giovanni conferma. Altre persone adulte trovano l'attività in **Esplora**, scelgono *Partecipo* e confermano. L'incontro compare in **La mia settimana**. Se l'orario cambia, ogni partecipante deve riconfermare.

## 4. Flusso in sintesi

```mermaid
flowchart LR
  subgraph S1["1. Scoperta"]
    A1["Locandina con QR, indirizzo web,<br/>calendario cartaceo [F]"]
    A2["Sito: Esplora, Come funziona,<br/>Accessibilità [P]"]
    A3["Iscrizione assistita [F]"]
    A1 --> A2
  end
  subgraph S2["2. Proposta o adesione"]
    B1["Proponi un'attività [P]"]
    B2["Motore: spazio, capienza,<br/>accessibilità, orari, orario proposto [P]"]
    B3["Conferma dell'organizzatore [P]"]
    B4["Partecipo con conferma esplicita [P]"]
    B1 --> B2 --> B3
  end
  subgraph S3["3. Incontro"]
    C1["La mia settimana [P]"]
    C2["Incontro in uno spazio di comunità [F]"]
    C1 --> C2
  end
  subgraph S4["4. Dopo l'incontro"]
    D1["Nuova data: riconferma dei partecipanti [P]"]
    D2["Segnala: in attesa di moderazione umana [P]"]
  end
  A2 --> B1
  A2 --> B4
  A3 --> B1
  A3 --> B4
  B3 --> C1
  B4 --> C1
  C2 --> D1
  C2 --> D2
  D1 --> C1
```

## 5. Blueprint per fase

Corsie: azioni della persona, touchpoint fisici, touchpoint digitali, front-stage (facilitatori, organizzatori), back-stage (moderazione, gestione spazi), processi di supporto (Community Activity Engine, Guardian). La linea di interazione separa la persona dai touchpoint; la linea di visibilità separa il front-stage dal back-stage.

### 5.1 Scoperta

| Corsia | Cosa succede |
|---|---|
| Azioni della persona | Nota una locandina o il calendario cartaceo [F]. Apre il sito inquadrando il QR o digitando l'indirizzo [F]. Sfoglia le attività in Esplora [P]. Se lo desidera, ingrandisce con lo zoom del browser o usa la lettura ad alta voce [P]. |
| Touchpoint fisici | Locandine con QR code che apre direttamente il sito, senza scaricare app [F]. Indirizzo web breve e leggibile stampato sotto il QR [F]. Calendario cartaceo delle attività [F]. Sportello di iscrizione assistita [F]. |
| Touchpoint digitali | Sito web responsive [P]. Sezioni Esplora, Come funziona, Accessibilità e Informazioni sulla salute [P]. Installazione come PWA solo come opzione, mai come requisito [F]. |
| Front-stage | Facilitatori digitali o volontari mostrano il sito a chi lo chiede [F]. |
| Back-stage | Catalogo degli spazi con orari, capienza e accessibilità: sintetico nella demo [P], aggiornato dai gestori degli spazi in futuro [F]. |
| Processi di supporto | Il motore interpreta gli interessi con un dizionario di sinonimi, a regole e senza modelli di AI [P]. Il modulo Knowledge mostra solo contenuti di fonti istituzionali [P]. |

### 5.2 Proposta o adesione

| Corsia | Cosa succede |
|---|---|
| Azioni della persona | In Proponi descrive l'attività con parole sue e sceglie quanti posti [P]; disponibilità e zona vengono dal suo profilo, in I miei interessi [P]. Può segnalare il desiderio di ripeterla ogni settimana [D: dato salvato, ricorrenza non automatica]. In alternativa apre un'attività, sceglie *Partecipo* e conferma in modo esplicito [P]. Può inviare all'organizzatore uno dei messaggi strutturati [P]. |
| Touchpoint fisici | Iscrizione assistita: un operatore inserisce la proposta o l'adesione insieme alla persona, che conferma [F]. |
| Touchpoint digitali | Modulo Proponi, scheda attività con spazio, orario, posti e accessibilità, schermata di conferma, messaggi strutturati [P]. |
| Front-stage | L'organizzatore corregge gli interessi riconosciuti e sceglie tra l'orario consigliato e tre alternative; lo spazio è proposto dal motore [P]. Scelta di uno spazio diverso [F]. Vede le adesioni e i messaggi strutturati, senza numeri di telefono né indirizzi privati [P]. |
| Back-stage | Revisione umana delle nuove proposte nelle prime fasi di un pilota [F, da validare]. Il gestore conferma la disponibilità dello spazio [F]. |
| Processi di supporto | Orchestrator instrada la richiesta [P]. Community suggerisce uno spazio di comunità [P]. Community sceglie solo spazi senza barriere con posti e orari di apertura; Scheduling propone l'orario [P]. Reciprocity mostra in Esplora "Potresti imparare" e "Puoi dare una mano con", senza obblighi [P]. Guardian blocca testi con soldi, temi di salute, dati personali, luoghi privati, finalità romantiche o minori, e controlla posti, maggiore età e sovrapposizioni [P]. Nessuna adesione avviene senza conferma [P]. |

### 5.3 Incontro

| Corsia | Cosa succede |
|---|---|
| Azioni della persona | Consulta La mia settimana: giorno, orario, spazio e cosa portare [P]. Può ascoltare i dettagli con la lettura ad alta voce [P]. Va all'incontro in presenza [F]. |
| Touchpoint fisici | Spazio di comunità aperto e frequentato: biblioteca, centro civico, laboratorio, sede associativa o scuola [F]. Indicazioni all'ingresso [F]. |
| Touchpoint digitali | La mia settimana [P]. Se l'orario cambia, ogni partecipante deve riconfermare [P]. |
| Front-stage | L'organizzatore accoglie il gruppo. Un referente dello spazio è presente o raggiungibile [F, da validare]. |
| Back-stage | La gestione spazi cura apertura, accessibilità effettiva ed eventuali attrezzature [F]. La moderazione si raggiunge con il pulsante Segnala [P per il pulsante, F per la moderazione]. |
| Processi di supporto | Scheduling gestisce la riprogrammazione [P]. Guardian consente solo spazi del catalogo di comunità, mai indirizzi privati [P]. |

### 5.4 Dopo l'incontro e ricorrenza

| Corsia | Cosa succede |
|---|---|
| Azioni della persona | Decide se tornare. L'organizzatore propone una nuova data, che i partecipanti confermano [P]. Ricorrenza automatica, per esempio settimanale [F]. Chiunque può segnalare un problema [P]. |
| Touchpoint fisici | Calendario cartaceo aggiornato con le date successive [F]. Possibilità di lasciare un commento allo sportello [F]. |
| Touchpoint digitali | Segnala crea una segnalazione nello stato "in attesa di moderazione umana" [P]. Nessuna valutazione a stelle, punteggio o classifica delle persone [P]. |
| Front-stage | Organizzatori e facilitatori raccolgono riscontri qualitativi, senza valutare le persone [F]. |
| Back-stage | La moderazione umana esamina le segnalazioni e può sospendere attività o account [F]. Nella demo non ci sono moderatori reali [D]. |
| Processi di supporto | Guardian blocca nuove adesioni alle attività segnalate finché la moderazione non decide [F, da validare]. Scheduling propone date successive compatibili con gli orari dello spazio [F]. |

## 6. Accesso senza smartphone e touchpoint fisici

- **Locandine con QR code.** Il QR apre direttamente il sito, senza download di app. Sotto il QR c'è l'indirizzo web scritto in chiaro, breve e in caratteri grandi, per chi preferisce digitarlo. La PWA resta un'opzione per chi la vuole.
- **Calendario cartaceo.** Riporta per ogni attività titolo, spazio pubblico, giorno, orario, cosa portare e come iscriversi. Non contiene dati personali dei partecipanti.
- **Iscrizione assistita.** Per chi non ha un dispositivo o preferisce non usarlo, un operatore o un facilitatore inserisce la proposta o l'adesione insieme alla persona, che conferma. Restano da definire chi svolge il ruolo, come si verifica l'identità (vedi IDENTITY_AND_PRIVACY.md) e come arrivano i promemoria.

## 7. Potenziali partner (nessun accordo attivo)

Sono categorie, non organizzazioni specifiche. Ogni ruolo è un'ipotesi da discutere con i diretti interessati.

| Categoria | Possibile ruolo | Limiti |
|---|---|---|
| Medici di medicina generale | Informare in modo generale che esistono attività di comunità; locandine in sala d'attesa | Nessun dato clinico verso il servizio; il medico resta il riferimento per i dubbi di salute |
| Case della Comunità | Locandine, calendario cartaceo, sportello di iscrizione assistita, eventuali spazi | Nessun accesso a dati sanitari; il servizio resta fuori dai percorsi clinici |
| Farmacie | Locandine e calendario cartaceo | Nessun riferimento a prodotti, farmaci o promozioni |
| Comuni | Spazi civici, comunicazione istituzionale, eventuale titolarità di un pilota | Oggi nessuna affiliazione; il nome "SaluteComune" non indica un ente locale |
| Biblioteche | Spazi per le attività, punto di scoperta, facilitazione digitale | Regole d'uso e orari decisi dai gestori |
| Uffici postali | Diffusione delle locandine sul territorio | Solo informazione |
| Associazioni e terzo settore | Organizzare e accompagnare attività; volontari facilitatori | Nessuna intermediazione economica; regole di tutela condivise |
| Centri di facilitazione digitale | Iscrizione assistita e accompagnamento all'uso del sito | Verifica dell'identità e consenso da definire |
| Scuole e università | Spazi; in futuro attività tra generazioni con studenti | Minori solo tramite scuole ed enti autorizzati, con protocolli dedicati; non nel prototipo |

## 8. Ruolo del SSN e delle ASL

- SaluteComune è **complementare** al Servizio Sanitario Nazionale, non alternativo. Non eroga prestazioni sanitarie e non sostituisce medici, farmacisti, ASL o Case della Comunità.
- Opera nell'area della prevenzione non clinica e della partecipazione sociale: attività, relazioni, uso degli spazi di comunità.
- La sezione Informazioni sulla salute mostra solo contenuti di fonti istituzionali. Per dubbi personali rimanda a medico, farmacista o servizi del SSN; in caso di emergenza indica il 112.
- Non è prevista alcuna integrazione con il Fascicolo Sanitario Elettronico o con sistemi clinici. Nessun dato sanitario entra nel servizio.
- Un'eventuale collaborazione con ASL o Case della Comunità riguarderebbe informazione e spazi, da concordare con l'ente. Oggi non esiste.

## 9. Stato degli elementi

| Elemento | Stato | Note |
|---|---|---|
| Personaggi e attività sintetici | Implementato nel prototipo | Solo personaggi adulti e immaginari |
| Catalogo di spazi di comunità | Implementato nel prototipo | Spazi sintetici, non luoghi reali |
| Proponi un'attività | Implementato nel prototipo | L'organizzatore conferma sempre |
| Suggerimento di spazio, verifica di capienza, accessibilità e orari, orario proposto | Implementato nel prototipo | Regole deterministiche |
| Interpretazione degli interessi | Implementato nel prototipo | Dizionario di sinonimi; AI cloud facoltativa che suggerisce interessi da confermare (chiamata reale NOT RUN) |
| Adesione con conferma esplicita | Implementato nel prototipo | |
| La mia settimana e riprogrammazione con riconferma | Implementato nel prototipo | |
| Messaggi strutturati | Implementato nel prototipo | Cinque messaggi; nessuna chat libera |
| Pulsante Segnala | Implementato nel prototipo | Crea una segnalazione "in attesa di moderazione umana" |
| Moderazione umana delle segnalazioni | Dimostrativo | Nella demo nessun moderatore reale riceve la segnalazione |
| Lettura ad alta voce su richiesta | Implementato nel prototipo | Sintesi vocale del browser; nessuna registrazione della voce |
| Zoom del browser fino al 200% (simulato), tastiera, lettura vocale su richiesta; lettore di schermo non provato | Implementato nel prototipo | Conformità WCAG 2.2 AA da verificare |
| Informazioni sulla salute | Implementato nel prototipo | Solo fonti istituzionali |
| Come funziona (trasparenza) | Implementato nel prototipo | |
| Ruoli di Reciprocity e Guardian nel nuovo flusso | Implementato nel prototipo | Verificati il 2/12 con `tests/activities.test.ts` e nel browser (percorso Giovanni, Sara, Paolo) |
| Interpretazione semantica con un modello linguistico | Visione futura | Da validare; le persone confermerebbero comunque |
| Locandine con QR code, indirizzo web leggibile | Visione futura | |
| Calendario cartaceo | Visione futura | |
| Iscrizione assistita | Visione futura | |
| PWA | Visione futura | Opzione, non requisito |
| Account reali, SPID, CIE | Visione futura | Vedi IDENTITY_AND_PRIVACY.md |
| Team di moderazione reale | Visione futura | |
| Ricorrenza automatica delle attività | Visione futura | Oggi si salva solo il desiderio di ripeterla |
| Partner territoriali | Visione futura | Solo categorie ipotetiche, nessun accordo |
| Partecipazione di minori | Visione futura | Solo tramite scuole ed enti autorizzati; da validare |

## 10. Rischi e mitigazioni (tutela delle persone)

| Rischio | Nel prototipo | Per un servizio reale |
|---|---|---|
| Uso improprio come servizio di incontri | Nessun profilo con foto, nessun follower, nessuna chat privata; attività di gruppo in spazi di comunità; solo messaggi strutturati | Regole d'uso chiare, segnalazione dedicata, moderazione umana, sospensione degli account |
| Molestie | Nessun testo libero tra persone; pulsante Segnala | Moderazione con tempi di risposta definiti; referente dello spazio; collaborazione con i servizi del territorio per i casi gravi |
| Luoghi isolati | Solo spazi del catalogo di comunità; nessun indirizzo privato | Spazi verificati con i gestori; attività solo negli orari di apertura |
| Contatti indesiderati | Nessun numero di telefono o indirizzo privato esposto | Contatti gestiti solo dall'area identità protetta; possibilità di lasciare un'attività in ogni momento |
| Truffe e richieste di denaro | Richieste di denaro vietate; Guardian blocca testi con soldi, euro, quote, IBAN o pagamenti (verificato da test). Classificatore a regole: le parafrasi possono sfuggire | Revisione delle proposte; informazioni sulle truffe tratte da fonti istituzionali |
| Attività inappropriate o pericolose | Proposte legate a spazi di comunità; pulsante Segnala | Linee guida sulle attività ammesse; regole del gestore dello spazio; responsabilità e coperture da chiarire |
| Minori | Solo personaggi sintetici adulti | Minori esclusi; un'eventuale estensione solo tramite scuole ed enti autorizzati, con protocolli di tutela e valutazione dedicata |

## 11. Domande aperte

- Chi sarebbe titolare del servizio in un pilota reale e chi ne risponderebbe.
- Chi modera, con quale formazione e con quali tempi di risposta.
- Come si gestiscono responsabilità e coperture durante attività pratiche, per esempio con attrezzi.
- Chi aggiorna i dati degli spazi e con quale frequenza.
- Come valutare gli effetti del servizio senza profilare le persone.
- Come rendere equivalenti il percorso digitale e quello assistito.
