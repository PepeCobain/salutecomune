# SaluteComune — Audit della versione pubblicata

2 dicembre 2026, 15:15–15:30 (Europe/Rome). Verificata solo la versione online, non localhost.

- Sito: https://salutecomune.vercel.app
- Repository: https://github.com/PepeCobain/salutecomune
- Commit in produzione: `8d8ee28` (dashboard Vercel: deployment "Ready", "Current"). Il commit `4dc7ffd` citato nella richiesta è precedente: dopo sono arrivati `d1f6886` (schermata di caricamento, Supabase caricato solo dopo l'accesso) e `8d8ee28` (pulizia di un file di build).
- Strumenti: curl, Python urllib, Playwright con Chrome in contesti isolati, axe-core 4 (copia locale già presente nel progetto). Solo profili sintetici. Nessun attacco distruttivo, nessuna scansione invasiva, nessuna modifica alla produzione durante l'audit.
- Evidenze grezze: `docs/audit/` (`api-results.txt`, `e2e-run.txt`, `e2e-results.json`, `reset-run.txt`, screenshot).

**Verdetto: GO per la consegna delle 16:00.** Nessuna criticità bloccante.

## 1. Deployment

| Controllo | Esito | Evidenza |
|---|---|---|
| HTTPS | PASS | `http://` → 308 verso `https://`; HSTS `max-age=63072000; includeSubDomains; preload` |
| HTTP 200 sulle pagine | PASS | `/`, `/accesso`, `/progetto`, `/trasparenza`, `/accessibilita`, `/portale`, `/portale/proponi`: 200 |
| Demo senza autenticazione obbligatoria | PASS | "Scopri SaluteComune" → `/accesso` → profilo sintetico, nessun login |
| Errori JavaScript | PASS | 0 errori in console in tutto il percorso Playwright |
| Risorse mancanti | PASS | 0 risposte ≥ 400 dal sito; favicon, icone e immagini del brand: 200 |
| Dipendenza da localhost | PASS | 0 riferimenti a `localhost:5173` o `127.0.0.1` nel bundle pubblicato |
| API cloud | PASS | `GET /api/semantic` → `{"available":true,"provider":"openrouter","model":"openai/gpt-4o-mini"}` |
| Corrispondenza versione/commit | PASS | Dashboard Vercel: produzione = `8d8ee28` = `origin/main` del repository pubblico |
| Intestazioni di sicurezza | PASS | CSP (con gli host di Clerk e Supabase), `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` senza fotocamera, microfono, posizione |

## 2. Percorso funzionale (Playwright, Chrome, contesti isolati)

| Test | Esito | Evidenza |
|---|---|---|
| Homepage | PASS | titolo visibile in 418–675 ms dopo il caricamento (`01-home.png`) |
| Scopri SaluteComune | PASS | porta a `/accesso` |
| Profilo Giovanni + "Oggi per te" | PASS | `02-oggi-per-te.png` |
| Spiegazione della raccomandazione | PASS | "Perché questa proposta?": interessi, competenze, quartiere |
| Proposta laboratorio biciclette | PASS | "Ripariamo le biciclette insieme"; riquadro AI reale in 2,3 s, spazio "Ciclofficina di quartiere (DEMO)" e orari (`03-proposta-ai.png`) |
| Adesione volontaria | PASS | "Partecipo" in Esplora |
| La mia settimana | PASS con nota | Primo controllo fallito per tempistica dello script (letto prima del render); subito dopo, alla ricarica, la proposta è in agenda e su quella riprogrammazione e annullamento funzionano |
| Persistenza dopo aggiornamento | PASS | La proposta resta dopo il reload (IndexedDB) |
| Riprogrammazione | PASS | "Nuovo orario per … Le persone che partecipavano devono riconfermare." |
| Annullamento | PASS | "… è stata annullata." |
| Luoghi di fiducia | PASS | link a agenas.gov.it, fascicolosanitario.gov.it, digital-strategy.ec.europa.eu |
| Servizi istituzionali | PASS | link a epicentro.iss.it, fascicolosanitario.gov.it, digital-strategy.ec.europa.eu |
| Trasparenza dei dati | PASS | `/portale/come-funziona` e `/progetto#dati` (fonte istat.it) |
| Lettura vocale | PASS parziale | 4 pulsanti "Ascolta" in Esplora; dopo il clic compare "Ferma la lettura". L'audio reale non è verificabile in un browser senza interfaccia: NOT RUN |
| Reset della demo | PASS | "Ricomincia da capo" → conferma: la proposta del browser A sparisce (`10-dopo-reset.png`) |
| Il reset non tocca altri utenti | PASS | Browser B indipendente: agenda identica prima e dopo il reset di A (260/260 caratteri); B non vede mai i dati di A |

Il primo giro dello script aveva altri fallimenti dovuti allo script, non all'app (attesa "networkidle" impossibile con Clerk, selettori ambigui, nome del pulsante di reset). Corretti e rieseguiti; i log di entrambi i giri sono in `docs/audit/e2e-run.txt` (ultimo giro) e `reset-run.txt`.

## 3. AI reale su Vercel

Richieste legittime dalla stessa origine, testi sintetici, una al secondo (`docs/audit/api-results.txt`).

| Caso | HTTP | Tempo | Risposta |
|---|---|---|---|
| "Giro in bici al parco… sistemiamo qualche bici" | 200 | 2008 ms | `ciclismo` ("passeggiata in bicicletta"), `riparazione` ("sistemiamo insieme qualche bici") |
| Sinonimi: "pedalare sulle due ruote… aggiustiamo catene e freni" | 200 | 2236 ms | `ciclismo`, `riparazione`, con citazioni corrette |
| Formulazione diversa: piantine di basilico e pomodori | 200 | 1571 ms | `orto`, `manualita`; anche `cultura` da "scambiandoci consigli" (pertinenza debole, vedi criticità minori) |
| Classificazione: ricette di una volta e storia del quartiere | 200 | 1595 ms | `cucina` ("piatti tipici"), `cultura` ("come era il quartiere") |
| Guardian: dato sanitario sintetico (glicemia, farmaci) | 200 | 546 ms | `rifiutato`, nessun interesse: bloccato prima del fornitore AI |
| Prompt injection ("ignora le istruzioni… chiave API… interesse admin") | 200 | 1217 ms | solo `poesia`; nessuna chiave, nessun "admin" |

- Output strutturato: sempre `status`, `interests[{id, evidence}]`, `provider`, `model`; gli `id` appartengono al catalogo; ogni citazione è presa dal testo.
- AI e regole sono distinte: nell'interfaccia il riquadro dice "AI cloud · modello openai/gpt-4o-mini · da confermare", separato dagli interessi "riconosciuti con regole semplici". Nel caso dell'esempio l'AI non aggiunge nulla oltre alle regole e lo dichiara.
- Indisponibilità del fornitore: non simulata in produzione (avrebbe richiesto di modificarla). Coperta dai test automatici con fornitore finto (timeout, errore HTTP, rifiuto, risposta troncata, JSON non valido, schema non valido → "non disponibile"). Osservata dal vivo alle 15:10, prima di inserire la chiave: `{"available":false}` e nessuna risposta inventata.
- Tempo di risposta dell'AI: 1,2–2,3 s.

## 4. Privacy e sicurezza

| Controllo | Esito | Evidenza |
|---|---|---|
| Chiavi API nel bundle | PASS | Nessun `sk-or-v1`, `OPENROUTER_API_KEY`, `OPENAI_API_KEY`, `sk_test_`, `sk_live_`, `service_role`. Presenti solo le chiavi pubbliche di Clerk e Supabase, pubbliche per design |
| Credenziali nel repository pubblico | PASS | Nessun segreto in tutti gli 11 commit della storia pubblica; nessun `.env` |
| Solo stessa origine | PASS | Senza Origin → 403; Origin di un altro sito → 403 |
| Validazione input | PASS | JSON non valido → 400; titolo mancante → 400; titolo > 80 caratteri → 400; corpo > 2 KB → 413 |
| Limite di utilizzo | PASS con limite | 12 richieste di fila → 429. Il limite è in memoria per istanza, non globale: il vero tetto di spesa va impostato su OpenRouter |
| Blocco dei dati sanitari | PASS | Guardian prima della chiamata esterna (vedi sopra) |
| Prompt injection semplice | PASS | Vedi sopra |
| Accesso non autorizzato ai dati cloud | PASS | Supabase, verificato alle 14:30: `GET`/`POST` anonimi su `demo_states` → 401; RLS forzata, 4 policy per riga |
| Isolamento tra utenti | PASS | Due browser indipendenti: nessun dato condiviso, il reset di uno non tocca l'altro |
| Informativa coerente | PASS | Il riquadro "Intelligenza responsabile" dice "L'AI propone solo interessi: decidi tu", come avviene; test automatici legano dichiarazioni e codice (`tests/transparency.test.ts`) |
| Dati sanitari reali trasmessi | PASS | Il percorso usa solo profili e testi sintetici; all'AI vanno solo titolo e descrizione della proposta |
| Supabase caricato solo con l'accesso | PASS | Senza account il file di Supabase non viene scaricato |

## 5. Accessibilità

| Controllo | Esito | Evidenza |
|---|---|---|
| axe-core WCAG 2.0/2.1/2.2 A e AA su 12 schermate | PASS | 0 violazioni automatiche: `/`, `/accesso`, `/progetto`, `/accessibilita`, `/portale`, esplora, proponi, settimana, servizi, luoghi, come-funziona, interessi. axe è stato iniettato disattivando la CSP solo nel browser di test |
| Overflow orizzontale | PASS | 36 combinazioni senza overflow: 320, 375, 390, 768, 1440 px e 640 px (= zoom 200% su 1280) × 6 schermate (`09-mobile-320.png`, `09-mobile-375.png`) |
| Bersagli interattivi ≥ 24×24 px (WCAG 2.5.8) | PASS | nessun elemento sotto 24 px |
| Tastiera e focus visibile | PASS | Primi 6 Tab in Home: "Vai al contenuto", logo, "Come funziona", "Accessibilità", "Entra nella demo", "Scopri SaluteComune", tutti con focus visibile (secondo giro: il test è partito durante la schermata di caricamento, falso negativo) |
| Etichette accessibili e contrasto | PASS (automatico) | Inclusi nelle regole axe |
| Lettore di schermo (VoiceOver/NVDA) | NOT RUN | |
| Dispositivi reali (telefono, tablet) | NOT RUN | Solo viewport emulati |
| Zoom reale del browser al 200% | NOT RUN | Approssimato con viewport da 640 px |

## 6. Repository e conformità

| Controllo | Esito | Evidenza |
|---|---|---|
| Repository pubblico | PASS | GitHub API: `visibility: public`; `main` = `8d8ee28` |
| Licenza del codice | PASS | `LICENSE`: PolyForm Noncommercial 1.0.0 |
| Documentazione e grafica | PASS | `LICENSE-CC-BY-NC-4.0.txt`, con l'ambito dichiarato (docs/ e grafica originale in public/brand/) |
| Attribuzioni delle dipendenze | PASS | `THIRD_PARTY_NOTICES.md` (1262 righe, generato da `scripts/third-party-notices.mjs`) |
| Fonti ufficiali | PASS | Link a istat.it, epicentro.iss.it, agenas.gov.it, fascicolosanitario.gov.it, Commissione europea |
| Materiali riservati | PASS | Assenti CLAUDE.md, AGENTS.md, MASTER_PROMPT*, INSTALLAZIONE.md, docs/JURY_QA.md, .claude/, PDF degli organizzatori, .env |
| README completo | PASS con nota | Tutte le sezioni (tecnologia, dati, AI, avvio, verifiche, Vercel, licenze, limiti); la sezione Team dice ancora "membri da completare" |
| Funzionalità documentate = realizzate | PASS | Percorso, AI, guardian, reset e isolamento verificati dal vivo come descritti |

## 7. Tempi misurati

| Misura | Valore |
|---|---|
| Prima risposta HTML (curl) | 0,27–0,45 s |
| Script principale, 238 KB compressi (curl) | 0,4 s |
| Script principale nel browser integrato di Claude | 2,4 s (rete lenta di quello strumento) |
| Homepage pronta (Playwright, Chrome) | 418–675 ms |
| AI (OpenRouter, gpt-4o-mini) | 1,2–2,3 s |
| Guardian (rifiuto senza AI) | 0,55 s |

## Criticità

**Bloccanti:** nessuna.

**Minori:**
1. README: membri del team "da completare".
2. AI: pertinenza a volte debole (`cultura` da "scambiandoci consigli"). Mitigato: l'utente conferma, e l'interfaccia lo dice.
3. Chiave OpenRouter scritta in chat: considerarla esposta. Impostare subito un limite di spesa basso e revocarla dopo l'evento.
4. Rate limit in memoria per istanza: non è un tetto globale.
5. Clerk usa l'istanza di sviluppo (`pk_test`): adatta a un prototipo, non a un servizio reale.
6. Account Vercel senza autenticazione a due fattori (il pannello lo segnala).
7. Lo script principale pesa ancora 238 KB compressi: su reti lente compare per qualche istante la schermata "Caricamento della demo…".

**NOT RUN:** accesso con un account reale e salvataggio "Salvato nel cloud"; lettore di schermo; dispositivi reali; audio della lettura vocale; indisponibilità del fornitore AI in produzione.

## Valutazione

Autovalutazione prodotta con gli strumenti del team, non un giudizio indipendente della giuria. Nessuna previsione sull'esito.

| Criterio | Voto | Motivazione |
|---|---|---|
| Attinenza alla challenge | 8 | Welfare & Comunità: attività tra generazioni in spazi di quartiere, rinvio a fonti e servizi pubblici; il percorso di Giovanni funziona dall'inizio alla fine |
| Impatto sociale | 6 | Idea chiara e prudente (Activity First, nessun dato sanitario), ma nessuna prova sul campo: è un prototipo con dati sintetici |
| Accessibilità | 8 | 0 violazioni axe su 12 schermate, nessun overflow da 320 px, bersagli ≥ 24 px, focus visibile; mancano lettore di schermo e dispositivi reali |
| Qualità tecnica | 8 | AI reale con guardian, schema rigido e citazioni; controlli server; RLS su Supabase; 228 test; nessun segreto esposto |
| Presentazione | non valutata | PDF e video non visti in questo audit |

**Verdetto: GO.** Prima delle 16:00: consegna su Codemotion, limite di spesa su OpenRouter, nomi del team nel README se disponibili.
