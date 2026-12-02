# SaluteComune — Script della demo dal vivo

Durata: circa 2 minuti e mezzo. Versione da 3 minuti per la giuria: `docs/DEMO_GUIDE.md`. Browser Chrome, https://salutecomune.vercel.app o http://localhost:5173, finestra larga o telefono. Dati sintetici.

## 1. Prima di salire sul palco

1. Avvia l'app:
   ```bash
   npm run dev
   ```
2. Apri http://localhost:5173/accessibilita → "Ricomincia da capo" → "Sì, cancella". La demo riparte con le 4 attività di esempio e senza il laboratorio di Giovanni.
3. Zoom del browser al **100%** (Cmd-0 per tornarci). È la stessa condizione dei controlli di accessibilità e delle schermate di backup.
4. Audio del computer acceso se si vuole mostrare "Ascolta".
5. Tieni pronto il video di backup (§ 4).

## 2. Percorso

| # | Profilo | Azioni | Cosa deve comparire | Cosa dire |
|---|---|---|---|---|
| 1 | — | Landing: sei principi, poi "Scopri SaluteComune" | Scelta del profilo; nessuna registrazione; nota sull'identità separata | "Profili sintetici, niente account." |
| 2 | Giovanni, 85 | Proponi → "Compila con l'esempio" → "Prepara la proposta" | Interessi: Riparazione (da "recuperare"), Ciclismo (da "biciclette"), Manualità (da "attrezzi"). Ciclofficina di quartiere. **"sabato 5 dicembre, dalle 09:00 alle 10:30 · consigliato"**, più 3 alternative. "4 persone… 3 sono libere" | "Regole semplici, correggibili. Numeri, mai nomi." |
| 3 | Giovanni | "Pubblica la proposta" | "Proposta pubblicata… nessuno viene iscritto in automatico" | "Niente si pubblica senza conferma." |
| 4 | Sara, 22 | Esci → "Scopri SaluteComune" → Sara → Inizio: "Oggi per te" (oppure Esplora, primo suggerimento) | "Ripariamo le biciclette insieme" con "Perché questa proposta?": "Ti interessa: Ciclismo", "Potresti imparare: Riparare biciclette", "Si svolge nel tuo quartiere". Pulsanti Partecipo e Non ora | "Una sola proposta, con il perché. Suggeriamo attività, mai persone. L'età non conta." |
| 5 | Sara | "Partecipo" → "Sì, partecipo" | "Partecipi a…" | — |
| 6 | Paolo, 45 | Esci → "Scopri SaluteComune" → Paolo → Esplora → "Partecipo" → "Sì, partecipo" → "Vai a La mia settimana" → "Posso portare del materiale" | "Puoi dare una mano con: Riparare biciclette, Piccole riparazioni"; pulsante premuto | "Messaggi già pronti: nessuna chat privata." |
| 7 | Giovanni | Esci → "Scopri SaluteComune" → Giovanni → La mia settimana | "2 persone partecipano": Sara, e Paolo con "Posso portare del materiale" | — |
| 8 | Giovanni (facoltativo) | "Cambia orario" → "Sì, cambia orario" | Sabato 12 dicembre; Sara e Paolo "devono riconfermare" | "Nessuno viene spostato senza consenso." |
| 9 | qualsiasi | Come funziona → "I tuoi dati, le tue scelte" → riquadro AI cloud → "Dettagli tecnici" | Dati usati ed esclusi, dove restano, cosa riceve l'AI e il suo stato reale; registro con colonna Modalità ("regole" o "ai-cloud"); nessun testo | "Regole verificabili; l'AI propone solo interessi, decide la persona." |
| 10 | — (facoltativo) | Footer → "Il progetto" | Tabella dei criteri con i link alle prove; verifiche con data | "Tutto quello che diciamo è verificabile qui." |

Gli orari del punto 2 valgono il 2 dicembre 2026. In un altro giorno il motore calcola orari diversi.

## 3. Se qualcosa va storto

- **Il laboratorio non compare in Esplora per Sara.** Controlla di aver premuto "Pubblica la proposta" (al punto 3 deve comparire il messaggio verde).
- **Orari diversi da quelli attesi.** Fai "Ricomincia da capo": un laboratorio pubblicato prima occupa il sabato 5 e il motore propone il 12.
- **Pagina bianca o errore.** Ricarica; se persiste, usa il video di backup.
- **Durante la demo non chiudere la scheda mentre un'azione sta salvando**: i dati sono nel browser.

## 4. Video di backup

13 schermate catturate dalla build reale con Playwright in `docs/demo-video/` (01-landing … 13-registro-regole), rigenerabili con lo script della cartella. **Video: NOT RUN.** Serve l'ffmpeg di Playwright, non installato: registrare lo schermo con Maiusc-Cmd-5 seguendo questo script.
