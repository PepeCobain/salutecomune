# SaluteComune — Checklist di pubblicazione (go/no-go)

Owner: release-specialist. Stato: **preparata, non eseguita**. Nessun remote, push o deploy è stato fatto da agenti: ogni passo di pubblicazione lo esegue una persona del team.

Destinazioni approvate dal team: repository GitHub **pubblico** e demo ufficiale su **Vercel** (build statica Vite + Vercel Function `api/semantic.ts`). Supabase e Clerk non sono usati: i dati restano nel browser di chi visita (IndexedDB), demo individuale senza sincronizzazione.

Scadenza: consegna 16:00 (Europe/Rome), obiettivo interno 15:40.

## 0. Decisioni che solo il team può prendere (bloccanti)

| # | Decisione | Stato |
|---|---|---|
| T1 | Titolare della licenza: oggi `Required Notice: Copyright 2026 Team SaluteComune` in `LICENSE`. Confermare o sostituire con i nomi/l'ente corretto. | **confermato** (14:12) |
| T2 | Diritti sul logo e sulla grafica di `public/brand/`: chi l'ha creata e se può essere distribuita con CC BY-NC 4.0. Se non confermati, togliere il logo da CC BY-NC e indicarlo come "tutti i diritti riservati" o sostituirlo. | **confermato**: logo originale del team, coperto da CC BY-NC 4.0 (14:12) |
| T3 | OK degli organizzatori su PolyForm Noncommercial 1.0.0 (codice) e CC BY-NC 4.0 (documenti e grafica). Il regolamento chiede una licenza che escluda l'uso commerciale; nessuna delle due va chiamata "open source". | da confermare |
| T4 | Account GitHub del team: creare il repository pubblico (vuoto, senza README/licenza generati da GitHub). | `PepeCobain/salutecomune`, deciso alle 14:12 |
| T5 | Login a Vercel con l'account del team, import del repository, variabili d'ambiente e chiave del fornitore AI. | da fare |
| T6 | Materiale da valutare (vedi § 1.2): `docs/JURY_QA.md`, `docs/PITCH.md`, `docs/DEMO_SCRIPT.md`. | **deciso** (14:12): `docs/JURY_QA.md` escluso; PITCH e DEMO_SCRIPT inclusi |
| T7 | Identità git usata per il commit pubblico (`git config user.name` / `user.email`): sarà visibile a tutti. | da verificare |

## 1. Contenuto del repository pubblico

### 1.1 Esclusi sempre (materiale interno o di preparazione)

| Percorso | Motivo |
|---|---|
| `CLAUDE.md` | istruzioni interne per gli agenti |
| `AGENTS.md` | istruzioni interne per gli agenti |
| `MASTER_PROMPT.md` | prompt di preparazione |
| `MASTER_PROMPT_INTEGRAZIONE.md` | prompt di preparazione |
| `INSTALLAZIONE.md` | istruzioni interne del kit di preparazione |
| `.claude/` (agenti, skill, `settings.local.json`) | configurazione interna; contiene anche skill di terze parti con licenze proprie |
| `docs/evidence/vitest-results.json` | risultato grezzo con percorsi locali (già in `.gitignore`) |
| `node_modules/`, `dist/`, `.vercel/`, `.env*`, `coverage/`, `test-results/`, `playwright-report/`, `*.log` | generati o segreti (già in `.gitignore`) |
| qualsiasi PDF, ricerca interna, materiale degli organizzatori | non autorizzati alla pubblicazione (oggi nessun PDF tracciato) |

Nota: `tests/benchmark/cases.ts` e `docs/benchmark/expectations-frozen-before-run-1.ts.txt` citano `CLAUDE.md` e `MASTER_PROMPT` in un commento. Il riferimento resterà senza file: è accettabile, oppure l'owner di quei file può riformulare il commento.

### 1.2 Da decidere (T6)

- `docs/JURY_QA.md`: preparazione alle domande della giuria. Consiglio: escludere, salvo decisione contraria.
- `docs/PITCH.md`, `docs/DEMO_SCRIPT.md`: utili a chi valuta la demo; il README cita `docs/PITCH.md`. Se esclusi, togliere il riferimento dal README.

### 1.3 Inclusi e obbligatori

`LICENSE`, `LICENSE-CC-BY-NC-4.0.txt`, `THIRD_PARTY_NOTICES.md`, `public/THIRD_PARTY_NOTICES.txt`, `README.md`, `vercel.json`, `package.json`, `package-lock.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `src/`, `api/`, `tests/`, `scripts/`, `public/`, `docs/` (salvo § 1.1 e § 1.2), `legacy/`.

## 2. Storia pulita: branch orfano con un solo commit

La storia privata (`main`, a partire da `893ed4f`) contiene i file interni: **non va mai pubblicata**. Si pubblica un branch orfano `public-main` con un solo commit pulito, preparato in una copia di lavoro separata così la cartella privata non viene toccata.

Prerequisiti: tutto il lavoro è committato su `main` privato; test e build passano (§ 4.1); T1–T3 confermati o accettati come rischio.

```bash
cd /percorso/filo-2050
git status --short                        # deve essere vuoto
git config push.default nothing           # un "git push" senza destinazione esplicita fallisce

# Copia di lavoro separata, staccata da main
git worktree add --detach ../filo-2050-public HEAD
cd ../filo-2050-public
git checkout --orphan public-main

# Togli il materiale interno (solo in questa copia)
git rm -r -q --ignore-unmatch CLAUDE.md AGENTS.md MASTER_PROMPT.md MASTER_PROMPT_INTEGRAZIONE.md INSTALLAZIONE.md .claude
# Se T6 lo decide: git rm -q docs/JURY_QA.md

# Controlli prima del commit
git status --short
git ls-files | grep -E '^(CLAUDE|AGENTS|MASTER_PROMPT|INSTALLAZIONE)|^\.claude/|\.env|\.pdf$'   # nessun risultato
git grep -I -n -E 'sk-[A-Za-z0-9_-]{16,}|OPENAI_API_KEY\s*=\s*\S'                              # nessun risultato
git grep -I -n -E '/Users/'                                                                      # nessun risultato

git config user.name; git config user.email   # T7: identità pubblica corretta
git commit -m "SaluteComune: prototipo per Long Life Hack 2026"
git log --oneline                             # deve mostrare UN solo commit
```

Pubblicazione (solo dopo il GO del team, § 5):

```bash
git remote add origin https://github.com/<account>/<repo>.git
git push -u origin public-main:main           # SOLO questo refspec
```

Mai: `git push origin main`, `git push --all`, `git push --mirror`, `--force`. Se il remote si aggiunge nella cartella privata, il `push.default nothing` impedisce push impliciti.

Correzioni dopo la pubblicazione: farle su `main` privato, poi nella copia `../filo-2050-public` riportare solo i file pubblici (per esempio `git checkout main -- <file>`), commit su `public-main`, `git push origin public-main:main`. Verificare ogni volta che i file di § 1.1 non rientrino.

Pulizia a fine evento: `git worktree remove ../filo-2050-public` (dalla cartella privata).

## 3. Vercel (dashboard, solo il team)

1. **Add New → Project → Import Git Repository**: scegliere il repository pubblico.
2. **Framework / Build**: lasciare quanto letto da `vercel.json` (`framework: vite`, `installCommand: npm ci`, `buildCommand: npm run build`, `outputDirectory: dist`). Root Directory: la radice del repository.
3. **Node.js**: `package.json` dichiara `engines.node >=22.12`; Vercel lo mappa sull'ultima major disponibile (oggi 26.x). Non serve altro.
4. **Settings → Environment Variables** (ambiente Production; Preview solo se serve):
   - `AI_ENABLED` = `true` per accendere l'AI cloud (qualsiasi altro valore la spegne);
   - `OPENAI_API_KEY` = la chiave, segnata come Sensitive;
   - `AI_MODEL` = nome del modello (senza, l'AI resta spenta).
   Mai valori nel repository, nei log, in chat o in variabili `VITE_*`. Le modifiche valgono dal deploy successivo: **Redeploy** dopo ogni cambio.
5. **Deploy**. Annotare l'URL di produzione (`https://<progetto>.vercel.app`).
6. **Deployment Protection**: l'URL di produzione deve aprirsi senza login (verificarlo in incognito). Le preview possono restare protette.
7. Facoltativo: il Vercel Toolbar sulle preview viene bloccato dalla CSP (carica script esterni). In produzione non serve; se dà fastidio, disattivarlo nelle impostazioni del progetto.

`vercel.json` contiene:

- rewrite SPA `/((?!api/).*)` → `/index.html`: i file statici e le funzioni hanno precedenza, `/api/*` non viene mai riscritto (un endpoint inesistente risponde 404, non con la pagina);
- `functions["api/semantic.ts"].maxDuration = 10` (la funzione chiude la chiamata al fornitore a 8 s);
- intestazioni su tutte le risposte: `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Content-Security-Policy: default-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'` (da `docs/SECURITY_REVIEW.md`).

## 4. Controlli

### 4.1 Prima del commit pubblico (locale)

| Controllo | Comando | Atteso |
|---|---|---|
| Installazione pulita | `npm ci` | exit 0 |
| Tipi | `npm run typecheck` | exit 0 |
| Test | `npm test` | tutti PASS; aggiornare i numeri nel README se cambiano |
| Build di produzione | `npm run build` | exit 0 |
| Avvisi di terze parti aggiornati | `node scripts/third-party-notices.mjs` | exit 0; rieseguire se cambiano le dipendenze |
| Nessun segreto nel bundle | `grep -rnE 'OPENAI_API_KEY\|AI_ENABLED\|AI_MODEL\|sk-[A-Za-z0-9_-]{16,}' dist/` | nessun risultato |
| CSP compatibile | `grep -o '<script[^>]*>' dist/index.html \| grep -vc 'src='` e `grep -nE 'https?://' dist/index.html dist/assets/*.css` | `0` script inline; nessuna risorsa esterna (l'unico URL atteso è nel commento di licenza di tailwindcss nel CSS) |

### 4.2 Dopo il deploy (su `https://<dominio>`)

| # | Controllo | Come | Atteso |
|---|---|---|---|
| D1 | Build di produzione | log di build su Vercel | `npm ci` e `npm run build` senza errori |
| D2 | Caricamento diretto di un indirizzo | `curl -s -o /dev/null -w '%{http_code}\n' https://<dominio>/portale/esplora`, poi aprirlo e ricaricarlo nel browser | 200, l'app si apre su Esplora |
| D3 | Intestazioni di sicurezza | `curl -sI https://<dominio>/` | presenti CSP, nosniff, Referrer-Policy, Permissions-Policy |
| D4 | Stato dell'API | `curl -s https://<dominio>/api/semantic` | JSON con `available` coerente con le variabili; mai la chiave |
| D5 | Endpoint inesistente | `curl -s -o /dev/null -w '%{http_code}\n' https://<dominio>/api/inesistente` | 404 (non la pagina dell'app) |
| D6 | Percorso Giovanni → Sara → Paolo → Giovanni | scenario del README | come descritto; con AI attiva, ogni interesse suggerito mostra la parola citata e si aggiunge solo dopo conferma |
| D7 | Larghezza smartphone | DevTools a 390 px e 320 px, poi uno smartphone reale se disponibile | nessuno scorrimento orizzontale, pulsanti utilizzabili |
| D8 | Finestra in incognito | nuova sessione privata | demo dall'inizio, nessun dato di altre sessioni (niente sincronizzazione) |
| D9 | Fallback con AI spenta | `AI_ENABLED` ≠ `true` (o chiave rimossa) → Redeploy | `/api/semantic` dice non disponibile; Proponi funziona con le regole; l'interfaccia lo dichiara |
| D10 | Nessun segreto nel bundle pubblicato | scaricare gli asset (`curl -s https://<dominio>/ \| grep -o '/assets/[^"]*'`, poi `curl` di ciascuno) e cercare `OPENAI_API_KEY`, `AI_ENABLED`, `AI_MODEL`, `sk-` | nessun risultato |
| D11 | Console del browser | DevTools → Console durante D6 | nessun errore, salvo al massimo la segnalazione CSP `unsafe-eval` causata dal controllo `Function('')` di zod (innocua, vedi § 6) |
| D12 | Avvisi di terze parti | `https://<dominio>/THIRD_PARTY_NOTICES.txt` | il file si apre |
| D13 | Repository | pagina GitHub | un solo commit, `LICENSE` e `README.md` visibili, nessun file di § 1.1 |

Registrare per ogni controllo PASS / FAIL / NOT RUN con ora e chi l'ha eseguito. Un controllo non eseguito resta NOT RUN.

## 5. Criteri GO / NO-GO

**NO-GO** se anche uno solo è vero:

- un file di § 1.1 è nel repository pubblico o nella sua storia;
- un segreto compare nel repository, nel bundle, nei log o nella risposta di `/api/semantic`;
- test o build falliscono sul commit pubblicato;
- D2, D4, D6 o D9 falliscono;
- T3 (OK degli organizzatori sulla licenza) è esplicitamente negato.

**GO** con rischio dichiarato se T1/T2 non sono confermati entro le 15:40: pubblicare indicando nel README "titolare e diritti sul logo in corso di conferma" (già scritto) e risolverli subito dopo.

Piano B se Vercel non è pronto alle 15:40: consegnare il link al repository e mostrare la demo in locale (`npm run build && npm run preview`), che funziona senza AI con le sole regole.

## 6. Note tecniche sulla CSP (build del 2 dicembre, 13:42)

Controllato `dist/index.html` prodotto da `vite build` (Vite 8.4.1, locale):

- nessuno script inline: un solo `<script type="module" src="/assets/...">` e un foglio di stile dello stesso sito;
- nessuna risorsa esterna in HTML o CSS (niente font remoti, nessun `url()` nel CSS);
- immagini e icone dallo stesso sito;
- unico `fetch` del bundle: il preload dei moduli di Vite, sullo stesso sito; le chiamate a `/api/semantic` sono sullo stesso sito, quindi ammesse da `connect-src 'self'`;
- zod prova `Function('')` per scegliere la modalità veloce: senza `'unsafe-eval'` il browser la blocca, zod lo intercetta e usa la modalità senza eval. Può comparire una segnalazione CSP in console, senza effetti sul funzionamento. Per eliminarlo, l'owner di `src/` può impostare `z.config({ jitless: true })`;
- la chiamata al fornitore AI parte dalla funzione server, non dal browser: la CSP non la riguarda.

Il controllo va ripetuto sulla build finale, dopo l'integrazione dell'AI cloud nel frontend.
