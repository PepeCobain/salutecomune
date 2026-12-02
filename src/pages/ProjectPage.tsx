import { Link } from 'react-router-dom';
import { DataChoices } from '../components/DataChoices';
import { LinkButton, PageTitle } from '../components/ui';
import evidence from '../data/evidence.json';
import { ENGINE } from '../data/transparency';

const ROME = new Intl.DateTimeFormat('it-IT', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Rome',
});
const when = (iso?: string | null) => (iso ? ROME.format(new Date(iso)) : 'data non disponibile');

const CRITERIA = [
  {
    name: 'Attinenza alla challenge',
    evidence: 'Welfare & Comunità: partecipazione e relazioni tra generazioni intorno ad attività di quartiere.',
    links: [['#missione', 'Missione'], ['#contesto', 'Contesto']],
  },
  {
    name: 'Impatto',
    evidence: 'Attività condivise in spazi reali e continuità delle relazioni (La mia settimana, riconferma). Nessuna misura di impatto ancora raccolta.',
    links: [['#oltre-lo-schermo', 'Oltre lo schermo']],
  },
  {
    name: 'Accessibilità',
    evidence: 'Una sola interfaccia per tutte le età: percorso completo da tastiera, lettura vocale su richiesta, opzione Testo più grande, testi semplici. Zoom al 200% verificato in simulazione.',
    links: [['#accessibilita', 'Accessibilità']],
  },
  {
    name: 'Qualità tecnica',
    evidence: 'Motore a regole verificabili, AI cloud facoltativa con ripiego a regole, controlli di sicurezza, test automatici e benchmark con aspettative fissate prima.',
    links: [['#algoritmo', 'Algoritmo'], ['#dati', 'Dati'], ['#verifiche', 'Verifiche']],
  },
  {
    name: 'Presentazione',
    evidence: 'Percorso dimostrativo completo: Giovanni propone, Sara e Paolo partecipano, l’orario cambia con consenso.',
    links: [['/accesso', 'Entra nella demo']],
  },
] as const;

const ALGORITHM = [
  'Testo → interessi. Le parole della proposta vengono confrontate con un dizionario di interessi; chi propone vede da quale parola nasce ogni interesse e lo corregge. Se l’AI cloud è attiva, suggerisce altri interessi dello stesso catalogo, ciascuno con la parola da cui nasce: si aggiungono solo con un clic.',
  'Interessi → spazio. Si considerano solo spazi comunitari senza barriere d’accesso, aperti e con posti sufficienti. Vince il più adatto all’attività; a parità, quello del quartiere di chi propone.',
  'Spazio e disponibilità → orario. Tra gli orari in cui lo spazio è aperto e chi propone è libero, vince quello in cui sono libere più persone con interessi in comune. Prima delle adesioni chi propone vede solo numeri, mai nomi.',
  'Esplora. A ogni persona suggeriamo attività del suo quartiere per interessi in comune e competenze complementari, con il perché; le altre restano visibili. Età, genere, aspetto, religione e salute non contano.',
  'Sicurezza. Prima di pubblicare, controlli a regole sul testo: soldi, temi di salute, dati personali, luoghi privati, finalità romantiche, minori. A ogni adesione: maggiore età, posti liberi e sovrapposizioni.',
];

const DEPENDENCIES = 'React, React Router, Zod, Zustand (MIT), Dexie (Apache-2.0), Lucide (ISC)';

export function ProjectPage() {
  const { tests, benchmark, accessibility: a11y, notRun } = evidence;
  return (
    <>
      <PageTitle
        title="Il progetto"
        intro="SaluteComune è un prototipo indipendente e non commerciale. Qui trovi missione, scelte tecniche, dati e verifiche."
      />

      <div className="space-y-10">
        <section aria-labelledby="criteri">
          <h2 id="criteri" className="text-2xl font-bold text-petrolio">
            Dove trovare cosa
          </h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-bordo" tabIndex={0} aria-label="Criteri e prove, scorribile">
            <table className="w-full text-left">
              <caption className="sr-only">Criteri di valutazione e dove si vedono nel prototipo</caption>
              <thead className="bg-sfondo">
                <tr>
                  <th scope="col" className="px-4 py-3">Criterio</th>
                  <th scope="col" className="px-4 py-3">Cosa mostriamo</th>
                  <th scope="col" className="px-4 py-3">Dove</th>
                </tr>
              </thead>
              <tbody>
                {CRITERIA.map((c) => (
                  <tr key={c.name} className="border-t border-bordo align-top">
                    <th scope="row" className="px-4 py-3 font-bold text-petrolio">{c.name}</th>
                    <td className="px-4 py-3">{c.evidence}</td>
                    <td className="px-4 py-3">
                      <ul className="space-y-1">
                        {c.links.map(([to, label]) => (
                          <li key={to}>
                            <Link to={to.startsWith('#') ? `/progetto${to}` : to} className="inline-flex min-h-12 min-w-12 items-center font-semibold text-primario underline underline-offset-4">
                              {label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="missione" aria-labelledby="missione-t" className="scroll-mt-6">
          <h2 id="missione-t" className="text-2xl font-bold text-petrolio">Missione</h2>
          <p className="mt-2">
            Aiutare generazioni diverse a incontrarsi intorno a ciò che amano fare, con attività di gruppo in spazi di
            quartiere. Le persone propongono, altre persone scelgono di partecipare, la tecnologia facilita. Suggeriamo
            attività, mai persone.
          </p>
          <p className="mt-2">
            Realizzato per il Long Life Hack (Codemotion, MAXXI Roma, 2 dicembre 2026), challenge Welfare & Comunità. Non è
            affiliato a Comuni, ASL, SSN o altre istituzioni.
          </p>
        </section>

        <section id="contesto" aria-labelledby="contesto-t" className="scroll-mt-6">
          <h2 id="contesto-t" className="text-2xl font-bold text-petrolio">Contesto</h2>
          <p className="mt-2">
            Al 1° gennaio 2026 in Italia una persona residente su quattro ha 65 anni o più: 14 milioni 821mila su 58
            milioni 943mila, il 25,1% (dati provvisori).
          </p>
          <p className="mt-1 text-muted">
            Fonte:{' '}
            <a
              href="https://www.istat.it/comunicato-stampa/indicatori-demografici-anno-2025/"
              target="_blank"
              rel="noreferrer noopener"
              className="font-semibold text-primario underline underline-offset-4"
            >
              ISTAT, Indicatori demografici – Anno 2025 (si apre in una nuova scheda)
            </a>
            , 31 marzo 2026.
          </p>
        </section>

        <section id="algoritmo" aria-labelledby="algoritmo-t" className="scroll-mt-6">
          <h2 id="algoritmo-t" className="text-2xl font-bold text-petrolio">Come funziona l’algoritmo</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-6">
            {ALGORITHM.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="mt-3 font-semibold">{ENGINE.explanation}</p>
          <p className="mt-1 text-muted">{ENGINE.nextStep}</p>
        </section>

        <section id="oltre-lo-schermo" aria-labelledby="oltre-t" className="scroll-mt-6">
          <h2 id="oltre-t" className="text-2xl font-bold text-petrolio">Oltre lo schermo</h2>
          <p className="mt-2">
            Le attività si svolgono in presenza, in spazi comunitari. Per chi non usa lo smartphone abbiamo progettato, ma
            non ancora realizzato, locandine con QR senza app da scaricare, un calendario cartaceo e l’iscrizione assistita
            negli spazi di comunità.
          </p>
          <p className="mt-2">
            Potenziali partner per spazi e diffusione: Case della Comunità, biblioteche, Comuni, farmacie, associazioni.
            <strong> Nessun accordo è attivo.</strong>
          </p>
        </section>

        <DataChoices />

        <section id="accessibilita" aria-labelledby="accessibilita-t" className="scroll-mt-6">
          <h2 id="accessibilita-t" className="text-2xl font-bold text-petrolio">Accessibilità</h2>
          {a11y.status === 'NOT RUN' ? (
            <p className="mt-2">Controlli automatici: NOT RUN.</p>
          ) : (
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>
                Controllo automatico axe: {a11y.axeViolations} violazioni su {a11y.axeAnalyses} analisi, a{' '}
                {(a11y.axeWidths ?? []).join(' e ')} px di larghezza.
              </li>
              <li>
                Scorrimento orizzontale controllato a {a11y.widths?.join(', ')} px: a 320 px{' '}
                {a11y.overflowAt320 ? 'compare' : 'non compare'}.
              </li>
              <li>Con zoom al 200% simulato {a11y.zoom200Overflow ? 'compare' : 'non compare'} lo scorrimento orizzontale.</li>
              <li>Percorso Giovanni → Sara completato solo da tastiera ({a11y.keyboardSteps} passi verificati).</li>
              <li>Ultima esecuzione: {when(a11y.ranAt)}.</li>
            </ul>
          )}
          <p className="mt-2">
            Obiettivo WCAG 2.2 AA, da verificare: <strong>non dichiariamo conformità</strong>.
          </p>
        </section>

        <section id="verifiche" aria-labelledby="verifiche-t" className="scroll-mt-6">
          <h2 id="verifiche-t" className="text-2xl font-bold text-petrolio">Verifiche</h2>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>
              Test automatici:{' '}
              {tests.status === 'NOT RUN' ? 'NOT RUN' : `${tests.passed} superati su ${tests.total} (${tests.status}), ${when(tests.ranAt)}`}.
            </li>
            <li>
              Benchmark di 100 casi con aspettative fissate prima dell’esecuzione:{' '}
              {benchmark.status === 'NOT RUN' ? 'NOT RUN' : `${benchmark.passed}/${benchmark.cases} (${benchmark.status})`}. La prima
              esecuzione era 94/100: abbiamo corretto il codice, mai le aspettative. Copre i controlli di sicurezza e le
              funzioni della prima versione; il motore delle attività e l’AI cloud hanno test separati, compresi nel totale
              qui sopra. L’AI cloud è provata solo con risposte simulate nei test: una chiamata reale dipende dalla chiave
              configurata sul server.
            </li>
          </ul>
          <p className="mt-3 font-semibold">Non ancora eseguiti (NOT RUN):</p>
          <ul className="mt-1 list-disc space-y-1 pl-6">
            {notRun.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>

        <section id="licenze" aria-labelledby="licenze-t" className="scroll-mt-6">
          <h2 id="licenze-t" className="text-2xl font-bold text-petrolio">Licenze e codice</h2>
          <p className="mt-2">
            Codice: PolyForm Noncommercial 1.0.0. Documenti e grafica originale, logo compreso: CC BY-NC 4.0. Licenze proposte, da confermare con gli organizzatori. Escludono l’uso commerciale e non sono licenze
            open source OSI. Le dipendenze restano sotto le proprie licenze (file THIRD_PARTY_NOTICES).
          </p>
          <p className="mt-2">Componenti usati: {DEPENDENCIES}.</p>
          <p className="mt-2">
            Repository GitHub:{' '}
            <a
              href="https://github.com/PepeCobain/salutecomune"
              target="_blank"
              rel="noreferrer noopener"
              className="font-semibold text-civico underline underline-offset-4 [overflow-wrap:anywhere]"
            >
              github.com/PepeCobain/salutecomune
              <span className="sr-only"> (si apre in una nuova scheda)</span>
            </a>
          </p>
        </section>

        <p>
          <LinkButton to="/accesso">Entra nella demo</LinkButton>
        </p>
      </div>
    </>
  );
}
