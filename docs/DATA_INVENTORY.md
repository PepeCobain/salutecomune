# SaluteComune — Inventario dei dati

Prototipo indipendente, solo dati sintetici. Stato al 2 dicembre 2026, 14:30. La fonte unica delle frasi mostrate nell'app è `src/data/transparency.ts`; `tests/transparency.test.ts` verifica che i campi del profilo dichiarati coincidano con lo schema `PersonaSchema` che l'unica chiamata di rete diretta del codice del browser sia quella verso `/api/semantic`, che Clerk e Supabase siano usati solo nei punti dichiarati e che la tabella Supabase abbia la Row Level Security.

## Dove stanno i dati

| Luogo | Cosa contiene | Chi lo vede |
|---|---|---|
| Browser di chi usa la demo (IndexedDB `salutecomune-demo-v2`) | Profili dimostrativi, attività, adesioni, messaggi già pronti, segnalazioni, registro delle operazioni, preferenze (`seeded`, `textSize`). Solo dopo l'accesso: in `localStorage` la chiave `salutecomune-account` con l'ID pseudonimo dell'account, per far ripartire la demo da capo all'uscita | Solo chi usa quel browser |
| Clerk (servizio di accesso), solo se si accede | Email, sessione e dati tecnici dell'accesso. Non entrano nel database della demo né nel motore | Clerk, secondo le sue condizioni (non verificate) |
| Supabase (database, regione UE Central EU Frankfurt `eu-central-1`), solo dopo l'accesso | Tabella `demo_states`: una riga per account con `user_id` (ID pseudonimo di Clerk, `sub`), `state` (copia della demo validata con Zod: profili sintetici, attività, adesioni, segnalazioni, registro senza testi) e `updated_at`. Nessuna email, nessun nome dell'account | Solo l'account proprietario (Row Level Security su select, insert, update e delete; nessun accesso anonimo) |
| Cloud: funzione `/api/semantic` su Vercel | Niente di salvato. Elabora titolo e descrizione della proposta solo se l'AI è attiva; nei log scrive solo codici di stato | — |
| Fornitore AI (OpenAI, oppure OpenRouter che inoltra al fornitore del modello) | Titolo e descrizione della proposta, solo se l'AI è attiva | Il fornitore, secondo le sue condizioni (non verificate) |
| Hosting (Vercel), solo versione online | Dati tecnici delle richieste delle pagine, come per ogni sito | Vercel, secondo le sue condizioni |

## Campi del profilo

| Campo | Uso reale | Entra nei suggerimenti | Va all'AI |
|---|---|---|---|
| Identificativo | Codice tecnico del profilo dimostrativo | no | no |
| Nome | Visibile a chi organizza le attività a cui partecipi | no | no |
| Età | Solo per verificare la maggiore età; non ordina mai i suggerimenti | no | no |
| Presentazione | Testo del profilo dimostrativo; il motore non la legge | no | no |
| Competenze offerte e cercate | Mostrano dove puoi dare una mano o cosa puoi imparare | sì | no |
| Interessi | Suggerimenti di attività in linea con ciò che ti piace | sì | no |
| Disponibilità settimanali | Proporre l'orario in cui sono libere più persone | solo nelle proposte | no |
| Quartiere | Le attività suggerite sono quelle del tuo quartiere; nessuna posizione GPS | sì | no |
| Preferenza in presenza o online | Usata solo dalla versione precedente: le attività sono sempre in presenza | no | no |
| Profilo selezionabile | Impostazione tecnica della demo | no | no |

## Testi liberi

| Testo | Dove va | Salvato |
|---|---|---|
| Titolo e descrizione di una proposta | Controlli del Guardian e riconoscimento degli interessi a regole; all'AI cloud solo se attiva | Nel browser, se la proposta viene pubblicata. Il testo inviato all'AI non viene salvato da noi |
| Domande in Informazioni sulla salute | Guardian e guide approvate, solo nel browser | No |
| Testi bloccati dal Guardian | Nessun invio | No |

## Cosa non raccogliamo

Diagnosi, referti, esami, farmaci e terapie, stime di rischio, posizione GPS, foto, telefono, email, indirizzi, documenti, fascia d'età ISTAT, elenco pubblico dei partecipanti.

## Cancellazione

- Accessibilità → "Ricomincia da capo" cancella i dati della demo in quel browser.
- In alternativa si possono cancellare i dati del sito dalle impostazioni del browser.
- Se si è effettuato l'accesso: "Cancella i miei dati dal cloud" (in alto, accanto al profilo) elimina la riga in Supabase e poi esce dall'account. "Ricomincia da capo", da connessi, riporta anche la copia nel cloud allo stato iniziale.
- Uscendo dall'account, la demo in quel browser riparte da capo: chi usa il browser dopo non vede i dati dell'account e non può salvarli nel proprio.
- Senza accesso non esistono copie nel cloud.

## Identità

L'accesso con Clerk è facoltativo e serve solo a salvare la demo nel cloud. Anche da connessi si sceglie un profilo dimostrativo: il motore non vede email né nome dell'account. In un pilota, l'accesso con SPID o CIE resterebbe in un'area separata e il motore vedrebbe solo uno pseudonimo, mai dati sanitari (`docs/IDENTITY_AND_PRIVACY.md`). Oggi non è attivo.
