# Consegna Codemotion — testi pronti

**Challenge:** 01 — Welfare & Comunità

**Titolo:** SaluteComune — Meno tempo online. Più tempo insieme.

**Repository:** https://github.com/PepeCobain/salutecomune

**Demo:** https://salutecomune.vercel.app

## Descrizione

SaluteComune è un prototipo indipendente e non commerciale di piattaforma digitale, progettato per contrastare l'isolamento sociale, favorire l'invecchiamento attivo e rafforzare le reti di comunità reali, in risposta alle trasformazioni demografiche previste per il 2050.

La nostra innovazione consiste nell'invertire la funzione obiettivo degli algoritmi digitali: non massimizzare il tempo trascorso online, ma le opportunità di partecipazione nella vita reale.

Con il paradigma Activity First, SaluteComune mette al centro le attività, non i profili personali. Le persone possono condividere interessi e competenze, proporre iniziative, partecipare ad attività di gruppo e organizzare la propria settimana. L'anziano diventa protagonista della comunità, senza obblighi di reciprocità.

SaluteComune Intelligence combina sei moduli a regole verificabili (Orchestrator, Reciprocity, Community, Scheduling, Knowledge e Guardian) con un'intelligenza artificiale semantica.

L'AI legge solo il testo di una proposta e suggerisce gli interessi collegati, citando le parole del testo; le regole scelgono spazi, orari e a chi suggerire l'attività, e spiegano ogni suggerimento. La decisione finale resta sempre della persona.

Contesto e impatto atteso: secondo ISTAT gli over 65 che vivono da soli passeranno da 4,6 a 6,6 milioni tra il 2025 e il 2050; secondo l'ISS (PASSI d'Argento 2023-2024) il 14% degli over 65 è a rischio di isolamento sociale. SaluteComune vuole offrire un modo semplice per uscire dall'isolamento partecipando ad attività reali nel proprio quartiere. È un prototipo con dati sintetici: l'impatto non è ancora misurato sul campo, e lo dichiariamo.

Il prototipo è sviluppato con React, TypeScript e Vite ed è pubblicato su Vercel, con l'AI attiva online tramite OpenRouter e un accesso facoltativo (Clerk) per salvare la demo nel cloud (Supabase).

La protezione dei dati fa parte dell'architettura: validazione lato server, isolamento degli account con Row-Level Security, dati minimi e controlli Guardian sugli input e sugli output dell'AI.

Non usiamo dati sanitari individuali. Il contesto demografico si basa su dati pubblici aggregati; persone, luoghi e attività della demo sono sintetici.

SaluteComune non sostituisce il medico o il Servizio Sanitario Nazionale: vuole affiancarli nella dimensione sociale della prevenzione, valorizzando le risorse del territorio e l'alfabetizzazione digitale.

Accessibilità, semplicità cognitiva e la prospettiva di punti di contatto fisici presso biblioteche, farmacie, ambulatori e Case della Comunità completano la visione del servizio.

Il successo di SaluteComune non si misura nel tempo trascorso sulla piattaforma, ma nelle opportunità di partecipazione che riesce a creare fuori da essa.

SaluteComune. Generazioni diverse. Una salute comune.
