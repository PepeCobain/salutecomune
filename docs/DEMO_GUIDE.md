# SaluteComune — Guida alla demo di 3 minuti

Prototipo indipendente e non commerciale, dati sintetici. Messaggio centrale: **Meno tempo online. Più tempo insieme.**
SaluteComune non ottimizza il tempo passato nell'app: cerca occasioni di partecipazione nella vita reale.

> Stato al 2 dicembre 2026, 13:50. I tempi sono stime: la prova a voce con il cronometro va fatta dal team (NOT RUN). La verifica automatica del percorso, fatta su un profilo nuovo con la build di produzione, è passata (14/14), con 0 richieste esterne e 0 errori in console.

## Prima di salire sul palco (5 minuti prima)

1. Aprite l'indirizzo della demo:
   - **ufficiale:** l'URL Vercel, da inserire qui dopo il deploy;
   - **di riserva:** `npm run dev` → http://localhost:5173.

   Meglio una finestra in incognito o un profilo pulito.
2. Accessibilità → "Ricomincia da capo" → "Sì, cancella". Devono restare le 4 attività di esempio, senza il laboratorio di Giovanni.
3. Zoom del browser al 100% (Cmd-0). Audio acceso se volete far sentire "Ascolta".
4. Come funziona → riquadro "AI cloud per riconoscere gli interessi": leggete lo **stato in questa versione**.
   - Se dice "attiva", al passo 3 compaiono i suggerimenti dell'AI.
   - Se dice "non attiva", restano le regole e lo si dice.
5. Facoltativo, per mostrare il cloud: in alto "Accedi per salvare (facoltativo)" con l'account del team. Deve comparire "Salvato nel cloud alle …". Se non compare, non accedete: la demo funziona uguale nel browser.
6. Tenete pronte le schermate di backup in `docs/demo-video/`.

## Percorso (3:00)

| Tempo | Schermo e clic | Cosa dire | Criterio |
|---|---|---|---|
| 0:00–0:25 | Homepage: titolo e "Cosa ci guida" (0 clic, scorrere) | "Al 1° gennaio 2026 una persona residente su quattro in Italia ha 65 anni o più (ISTAT, dati provvisori). Le loro passioni e competenze spesso restano a casa. SaluteComune è un prototipo indipendente: le persone propongono attività di gruppo nel quartiere, altre scelgono di partecipare. Affianca il SSN, non lo sostituisce." | Attinenza |
| 0:25–0:45 | "Scopri SaluteComune" → Giovanni, 85 anni (2 clic) | "Nessun account: profili sintetici. Una sola interfaccia per tutte le età, non una modalità speciale per anziani: pulsanti grandi, tastiera, lettura vocale e testo più grande su richiesta." | Accessibilità |
| 0:45–1:15 | Proponi → "Compila con l'esempio" → "Prepara la proposta" → "Pubblica la proposta" (4 clic) | "Giovanni scrive con parole sue; il testo qui è precompilato per la demo. Le regole riconoscono Riparazione, Ciclismo e Manualità e mostrano da quale parola nasce ognuno. L'AI cloud, se attiva, suggerisce altri interessi: li aggiunge lui, se vuole. Il motore sceglie la ciclofficina senza barriere e il sabato alle 9: 4 persone compatibili, 3 libere. Numeri, non nomi." | Innovazione, partecipazione dal basso |
| 1:15–1:45 | "Esci" → "Scopri SaluteComune" → Sara, 22 anni → Inizio: "Oggi per te" → "Partecipo" → "Sì, partecipo" (5–6 clic) | "Sara trova una sola proposta, non un feed infinito: il laboratorio di Giovanni. 'Perché questa proposta?': le interessa il ciclismo, può imparare a riparare biciclette, è nel suo quartiere. L'età non conta. Può dire 'Non ora' senza penalità. Partecipa solo confermando." | Innovazione algoritmica |
| 1:45–2:05 | "La mia settimana" (1 clic) | "Il tagliando con data, luogo e stato: Partecipi. Niente chat private, solo messaggi già pronti. L'obiettivo è trovarsi sabato in ciclofficina, non restare nell'app." | Partecipazione reale |
| 2:05–2:30 | "Come funziona" → "I tuoi dati, le tue scelte" (1 clic, scorrere) | "Cosa usiamo: interessi, competenze, quartiere. Cosa no: salute, età per ordinare, GPS, foto. Senza accesso tutto resta nel browser. Con l'accesso facoltativo, Clerk tiene l'email; in Supabase va solo una copia della demo legata a un codice anonimo, e ogni account vede solo la sua (Row Level Security). All'AI va solo il testo della proposta, mai il profilo. Il registro distingue 'regole' da 'ai-cloud'." | Trasparenza, sicurezza |
| 2:30–3:00 | "Luoghi di fiducia" (1 clic), poi chiusura | "Spazi di comunità per le attività. Casa della Comunità, medico e farmacia per orientarsi: non siamo collegati, rimandiamo alle fonti ufficiali e al 112. Per chi non usa lo smartphone abbiamo progettato locandine con QR, un calendario cartaceo e l'iscrizione assistita; in un pilota, SPID o CIE in un'area separata. Oggi niente di questo è attivo. Meno tempo online, più tempo insieme." | Impatto, visione |

**Se manca tempo:** togliete "La mia settimana" (lo dice già il messaggio di conferma), poi "Luoghi di fiducia" (si dice a voce).
**Se avanza tempo (+25 s):** Paolo partecipa e preme "Posso portare del materiale"; Giovanni in La mia settimana vede 2 partecipanti, poi "Cambia orario": Sara e Paolo devono riconfermare.

## Cosa non dire

- Non dire che l'AI sceglie persone, spazi o orari: suggerisce solo interessi, da confermare.
- Non mostrare una "Modalità Semplice": non esiste più, l'abbiamo sostituita con una sola interfaccia accessibile.
- Non dire che riduce l'isolamento o migliora la salute: non abbiamo misure di impatto.
- Non presentare partner, SSN, ASL, Comuni, SPID/CIE o l'accesso assistito come attivi o concordati.
- Non dire che i dati sono condivisi tra utenti: ogni account (o browser) ha la sua copia della demo.
- Non dichiarare conformità WCAG, residenza europea dei dati o assenza di conservazione da parte del fornitore AI.

## Se qualcosa va storto

- **Il laboratorio non compare per Sara.** Controllate che Giovanni abbia premuto "Pubblica la proposta".
- **Gli orari sono diversi.** "Ricomincia da capo": un laboratorio pubblicato prima occupa il sabato 5.
- **L'AI non risponde.** È previsto: restano le regole. Ditelo in una frase.
- **Il sito online non si apre.** Usate http://localhost:5173 con `npm run dev`, oppure le schermate di backup.

## Descrizione per la consegna su Codemotion

**Titolo:** SaluteComune — Rete digitale per la salute di comunità

**In breve (280 caratteri circa):** Prototipo indipendente e non commerciale. Le persone propongono attività di gruppo nel quartiere, altre scelgono di partecipare. Regole verificabili scelgono spazio senza barriere e orario; l'AI suggerisce solo interessi, da confermare. Suggeriamo attività, mai persone.

**Descrizione estesa:**
SaluteComune (challenge Welfare & Comunità) parte da un dato: al 1° gennaio 2026 in Italia una persona residente su quattro ha 65 anni o più (ISTAT, dati provvisori). Invece di trattare le persone anziane solo come destinatarie di servizi, valorizza passioni e competenze di tutte le generazioni.

Come funziona:
1. Chi ha una passione propone un'attività con parole sue.
2. Il motore a regole verificabili riconosce gli interessi, sceglie uno spazio comunitario senza barriere e propone l'orario in cui sono libere più persone compatibili. Chi propone vede numeri, non nomi.
3. Un'AI cloud facoltativa, tramite una funzione server, suggerisce altri interessi dal testo. La persona li conferma uno per uno.
4. Le altre persone trovano in "Oggi per te" una sola proposta motivata, e partecipano solo confermando.

Fiducia e dati:
- Nessun dato sanitario. Senza accesso, profili e attività restano nel browser. Con l'accesso facoltativo (Clerk), una copia della demo va in Supabase legata a un codice anonimo dell'account, protetta da Row Level Security; email e nome restano a Clerk.
- All'AI va solo il testo della proposta, dopo i controlli del Guardian (soldi, luoghi privati, dati personali, minori, temi di salute).
- Una sola interfaccia per tutte le età: tastiera, lettura vocale con voci del dispositivo, testo più grande.
- Complementare al SSN: non fa diagnosi e rimanda a medico, farmacista e 112.

Verifiche: le cifre aggiornate sono nella pagina "Il progetto" dell'app. Limiti dichiarati: lettori di schermo, smartphone reali e test con persone anziane non ancora eseguiti; nessun partner attivo.

Licenze proposte: PolyForm Noncommercial 1.0.0 per il codice, CC BY-NC 4.0 per documenti e grafica, da confermare con gli organizzatori.

Link: repository https://github.com/PepeCobain/salutecomune; demo Vercel da inserire dopo il deploy.
