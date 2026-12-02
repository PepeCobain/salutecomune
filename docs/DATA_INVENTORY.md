# SaluteComune — Inventario dei dati

Prototipo indipendente, solo dati sintetici. Stato al 2 dicembre 2026, 13:50. La fonte unica delle frasi mostrate nell'app è `src/data/transparency.ts`; `tests/transparency.test.ts` verifica che i campi del profilo dichiarati coincidano con lo schema `PersonaSchema` e che l'unica chiamata di rete del browser sia quella verso `/api/semantic`.

## Dove stanno i dati

| Luogo | Cosa contiene | Chi lo vede |
|---|---|---|
| Browser di chi usa la demo (IndexedDB `salutecomune-demo-v2`) | Profili dimostrativi, attività, adesioni, messaggi già pronti, segnalazioni, registro delle operazioni, preferenze (`seeded`, `textSize`) | Solo chi usa quel browser |
| Cloud: database | **Nessuno.** Non usiamo Supabase né altri database. Ogni browser ha la sua demo e le demo non si sincronizzano tra dispositivi | — |
| Cloud: funzione `/api/semantic` su Vercel | Niente di salvato. Elabora titolo e descrizione della proposta solo se l'AI è attiva; nei log scrive solo codici di stato | — |
| Fornitore AI (OpenAI) | Titolo e descrizione della proposta, solo se l'AI è attiva | Il fornitore, secondo le sue condizioni (non verificate) |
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
- Non esistono copie nel cloud da cancellare: l'app non le crea.

## Identità

Oggi non ci sono account: si sceglie un profilo dimostrativo. In un pilota, l'accesso con SPID o CIE resterebbe in un'area separata e il motore vedrebbe solo uno pseudonimo, mai dati sanitari (`docs/IDENTITY_AND_PRIVACY.md`). Oggi non è attivo.
