import { ArrowRight, CalendarDays, Check, Compass, Lightbulb, MapPin, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { exploreActivities, myActivities, type Suggestion } from '../agents/activities';
import { ActivityFacts, StatusMessage } from '../components/activity';
import { ExchangeProposal } from '../components/proposal';
import { JoinConfirm, WhySuggested, suggestionReasons, type Message } from '../components/suggestion';
import { Button, Card } from '../components/ui';
import { usePageTitle } from '../components/usePageTitle';
import { useDemo } from '../stores/demo';

const ACTIONS = [
  { to: '/portale/esplora', icon: Search, title: 'Esplora', text: 'Scopri le attività proposte da persone del quartiere e partecipa se ti va.' },
  { to: '/portale/proponi', icon: Lightbulb, title: 'Proponi', text: 'Trasforma una passione in un’attività da fare insieme.' },
  { to: '/portale/settimana', icon: CalendarDays, title: 'La mia settimana', text: 'Le attività a cui partecipi o che organizzi.' },
  { to: '/portale/servizi', icon: Compass, title: 'Informazioni sulla salute', text: 'Guide semplici da fonti ufficiali.' },
];

const linkClass = 'inline-flex min-h-12 items-center gap-2 font-semibold text-primario underline underline-offset-4';

/**
 * "Non ora" vale solo per questa sessione della pagina: resta in memoria finché non si ricarica,
 * non viene salvato, non penalizza l'attività e non viene registrato da nessuna parte.
 */
const skippedThisSession = new Map<string, string[]>();

function greeting(d: Date) {
  return d.getHours() < 18 ? 'Buongiorno' : 'Buonasera';
}

function TodayForYou({ personaId, suggested, others }: { personaId: string; suggested: Suggestion[]; others: Suggestion[] }) {
  const [skipped, setSkipped] = useState<string[]>(() => skippedThisSession.get(personaId) ?? []);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  // Prima le suggerite, poi le altre aperte a tutti. Si saltano quelle già scelte, complete o rimandate con "Non ora".
  const queue = (suggested.length > 0 ? [...suggested, ...others] : others).filter(
    (s) => s.activity.id === pinnedId || (!s.joined && s.freeSeats > 0 && !skipped.includes(s.activity.id)),
  );
  const current = queue.find((s) => s.activity.id === pinnedId) ?? queue[0];
  const nothingAtAll = suggested.length === 0 && others.length === 0;

  function notNow(id: string) {
    const next = [...skipped, id];
    skippedThisSession.set(personaId, next);
    setSkipped(next);
    setConfirming(false);
    setMessage(null);
  }

  function showAgain() {
    skippedThisSession.delete(personaId);
    setSkipped([]);
  }

  return (
    <section aria-labelledby="oggi" className="mb-8">
      <div className="rounded-2xl border-2 border-ambra bg-ambra-bg p-5 sm:p-6">
        <h2 id="oggi" className="text-sm font-bold tracking-wide text-ambra uppercase">
          Oggi per te
        </h2>
        <StatusMessage message={message} />

        {!current ? (
          nothingAtAll ? (
            <>
              <p className="mt-2 text-lg">Oggi non ci sono proposte in linea con i tuoi interessi. Puoi proporne una tu.</p>
              <Link to="/portale/proponi" className={linkClass}>
                <Lightbulb aria-hidden size={20} /> Proponi un’attività
              </Link>
            </>
          ) : (
            <>
              <p className="mt-2 text-lg">Per oggi non ci sono altre proposte da mostrarti qui. Le trovi tutte in Esplora.</p>
              <div className="mt-3 flex flex-wrap gap-3">
                {skipped.length > 0 && (
                  <Button variant="secondary" onClick={showAgain}>
                    Mostra di nuovo le proposte
                  </Button>
                )}
                <Link to="/portale/esplora" className={linkClass}>
                  Vai a Esplora <ArrowRight aria-hidden size={20} />
                </Link>
              </div>
            </>
          )
        ) : (
          <>
            <h3 className="mt-2 text-2xl font-bold break-words text-petrolio" aria-live="polite">
              {current.activity.title}
            </h3>
            <ActivityFacts activity={current.activity} />
            <WhySuggested s={current} why={suggestionReasons(current)} label="Perché questa proposta?" />

            {current.joined ? (
              <p className="mt-4 flex flex-wrap items-center gap-2 font-semibold text-primario">
                <Check aria-hidden size={20} /> Partecipi.{' '}
                <Link to="/portale/settimana" className="inline-flex min-h-12 items-center underline underline-offset-4">
                  Vai a La mia settimana
                </Link>
              </p>
            ) : confirming ? (
              <JoinConfirm
                activity={current.activity}
                onCancel={() => setConfirming(false)}
                onDone={(code, m) => {
                  setConfirming(false);
                  if (code === 'OK') setPinnedId(current.activity.id);
                  setMessage(m);
                }}
              />
            ) : (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button onClick={() => setConfirming(true)}>Partecipo</Button>
                <Button variant="secondary" onClick={() => notNow(current.activity.id)}>
                  Non ora
                </Button>
                <Link to="/portale/esplora" className={linkClass}>
                  Vedi tutte in Esplora <ArrowRight aria-hidden size={20} />
                </Link>
              </div>
            )}
            {!current.joined && !confirming && (
              <p className="mt-2 text-muted">“Non ora” mostra un’altra proposta. Non viene registrato e non cambia nulla.</p>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export function PortalHome() {
  const personas = useDemo((s) => s.personas);
  const activities = useDemo((s) => s.activities);
  const reports = useDemo((s) => s.reports);
  const current = useDemo((s) => s.currentPersonaId);
  const me = personas.find((p) => p.id === current);
  usePageTitle('Inizio');

  const now = new Date();
  const world = { personas, activities, reports };
  const entries = myActivities(world, current ?? '', now);
  const { suggested, others } = exploreActivities(world, current ?? '', now);
  const next = entries.find((e) => e.role === 'organizzo' || e.role === 'partecipo');
  const toReconfirm = entries.filter((e) => e.role === 'da-riconfermare').length;

  return (
    <>
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-petrolio sm:text-4xl">
          {greeting(now)}, {me?.name}
        </h1>
        <p className="mt-2 text-xl text-muted">Cosa ti piacerebbe fare?</p>
      </header>

      <ExchangeProposal key={`p-${current}`} me={me} personas={personas} />

      {current && <TodayForYou key={current} personaId={current} suggested={suggested} others={others} />}

      <ul className="grid gap-4 sm:grid-cols-2">
        {ACTIONS.map(({ to, icon: Icon, title, text }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex h-full flex-col items-start gap-2 rounded-2xl border-2 border-bordo bg-superficie p-4 hover:border-primario hover:bg-success-bg sm:flex-row sm:gap-4 sm:p-5"
            >
              <Icon aria-hidden className="mt-1 shrink-0 text-primario" size={32} />
              <span className="min-w-0 flex-1 break-words">
                <span className="block text-xl font-bold text-petrolio hyphens-auto">{title}</span>
                <span className="mt-1 block text-testo">{text}</span>
              </span>
              <ArrowRight aria-hidden className="mt-1 hidden shrink-0 text-primario sm:block" />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4">
        <Link to="/portale/luoghi" className={linkClass}>
          <MapPin aria-hidden size={20} /> Luoghi di fiducia: spazi di comunità e servizi per la salute
        </Link>
      </p>

      <section className="mt-8" aria-labelledby="prossimo">
        <h2 id="prossimo" className="text-2xl font-bold text-petrolio">
          La tua prossima attività
        </h2>
        {next ? (
          <Card className="mt-3">
            <p className="text-sm font-bold uppercase tracking-wide text-primario">
              {next.role === 'organizzo' ? 'Organizzi tu' : 'Partecipi'}
            </p>
            <p className="mt-1 text-lg font-bold text-petrolio">{next.activity.title}</p>
            <ActivityFacts activity={next.activity} />
          </Card>
        ) : (
          <p className="mt-2">Non hai ancora attività in programma.</p>
        )}
        {toReconfirm > 0 && (
          <p className="mt-3 font-semibold">
            {toReconfirm === 1 ? 'Un’attività ha cambiato orario' : `${toReconfirm} attività hanno cambiato orario`}:{' '}
            <Link to="/portale/settimana" className="text-primario underline underline-offset-4">
              riconferma in La mia settimana
            </Link>
            .
          </p>
        )}
      </section>
    </>
  );
}
