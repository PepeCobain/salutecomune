# Backup della demo: sequenza di immagini

13 schermate PNG (1280×800) catturate dalla build reale, il 2 dicembre 2026, in un contesto pulito con dati sintetici:
Giovanni propone e pubblica → Sara trova il laboratorio e partecipa → Paolo partecipa e invia "Posso portare del materiale" → Giovanni vede i partecipanti e cambia orario → registro "regole".

Per rigenerarle (app avviata con `npm run dev`):

```bash
python3 -I docs/demo-video/record_demo.py http://localhost:5173 docs/demo-video
```

**Video: NOT RUN.** La registrazione video di Playwright richiede il suo ffmpeg, che non è installato e non è stato scaricato senza autorizzazione. In alternativa, si può registrare lo schermo con la funzione di sistema di macOS (Maiusc-Cmd-5) seguendo `docs/DEMO_SCRIPT.md`.
