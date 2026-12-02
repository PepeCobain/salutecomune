import { Check, RefreshCw, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { myActivities, type WeekEntry } from '../agents/activities';
import { formatSlot } from '../agents/time';
import { AcceptedTicket } from '../components/proposal';
import { MESSAGE_LABELS, ReadAloud, StatusMessage, activitySpeech } from '../components/activity';
import { TICKET_STATE, Ticket } from '../components/ticket';
import { Button, Card, PageTitle } from '../components/ui';
import { useDemo } from '../stores/demo';
import type { StructuredMessage } from '../types/contracts';

type Message = { tone: 'success' | 'warning' | 'danger' | 'info'; text: string } | null;
type Pending = 'lascia' | 'orario' | 'annulla' | null;

const PARTICIPANT_MESSAGES: StructuredMessage[] = ['porto-materiale', 'chiedo-informazioni', 'altro-orario'];

function Confirm({ text, action, onYes, onNo }: { text: string; action: string; onYes: () => void; onNo: () => void }) {
  return (
    <div className="mt-4 rounded-xl border-2 border-bordo-forte bg-sfondo p-4">
      <p className="font-semibold">{text}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button onClick={onYes}>{action}</Button>
        <Button variant="ghost" onClick={onNo}>
          Annulla
        </Button>
      </div>
    </div>
  );
}

function OrganizerPanel({ entry, onMessage }: { entry: WeekEntry; onMessage: (m: Message) => void }) {
  const personas = useDemo((s) => s.personas);
  const reschedule = useDemo((s) => s.reschedule);
  const cancel = useDemo((s) => s.cancel);
  const [pending, setPending] = useState<Pending>(null);
  const a = entry.activity;
  const active = a.participants.filter((p) => p.status !== 'non-posso');
  const name = (id: string) => personas.find((p) => p.id === id)?.name ?? 'Una persona';

  return (
    <>
      <h3 className="mt-4 font-bold text-petrolio">
        {active.length === 0
          ? 'Nessuna adesione per ora'
          : active.length === 1
            ? '1 persona partecipa'
            : `${active.length} persone partecipano`}
      </h3>
      {active.length > 0 && (
        <ul className="mt-1 space-y-1">
          {active.map((p) => (
            <li key={p.personaId}>
              {name(p.personaId)}
              {p.status === 'da-riconfermare' && <span className="text-muted"> · deve riconfermare il nuovo orario</span>}
              {p.messages.length > 0 && (
                <span className="font-semibold text-primario"> · {p.messages.map((m) => MESSAGE_LABELS[m]).join(' · ')}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {pending === 'orario' ? (
        <Confirm
          text="Cerchiamo un nuovo orario adatto a te, a chi partecipa e allo spazio. Chi partecipa dovrà riconfermare."
          action="Sì, cambia orario"
          onNo={() => setPending(null)}
          onYes={() =>
            void reschedule(a.id).then((ok) => {
              setPending(null);
              onMessage(
                ok
                  ? { tone: 'success', text: `Nuovo orario per “${a.title}”. Le persone che partecipavano devono riconfermare.` }
                  : { tone: 'warning', text: 'Nelle prossime tre settimane non c’è un altro orario adatto. L’orario resta invariato.' },
              );
            })
          }
        />
      ) : pending === 'annulla' ? (
        <Confirm
          text={`Vuoi annullare “${a.title}”? Chi partecipa la vedrà come “Annullata da chi organizza” nella sua settimana.`}
          action="Sì, annulla l’attività"
          onNo={() => setPending(null)}
          onYes={() =>
            void cancel(a.id).then(() => {
              setPending(null);
              onMessage({ tone: 'info', text: `“${a.title}” è stata annullata.` });
            })
          }
        />
      ) : (
        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setPending('orario')}>
            <RefreshCw aria-hidden size={20} /> Cambia orario
          </Button>
          <Button variant="danger" onClick={() => setPending('annulla')}>
            <X aria-hidden size={20} /> Annulla l’attività
          </Button>
        </div>
      )}
    </>
  );
}

function ParticipantPanel({ entry, onMessage }: { entry: WeekEntry; onMessage: (m: Message) => void }) {
  const current = useDemo((s) => s.currentPersonaId);
  const leave = useDemo((s) => s.leave);
  const reconfirm = useDemo((s) => s.reconfirm);
  const toggleMessage = useDemo((s) => s.toggleMessage);
  const [pending, setPending] = useState<Pending>(null);
  const a = entry.activity;
  const mine = a.participants.find((p) => p.personaId === current);

  async function onReconfirm() {
    const code = await reconfirm(a.id);
    onMessage(
      code === 'OK'
        ? { tone: 'success', text: `Confermato: partecipi a “${a.title}” nel nuovo orario.` }
        : { tone: 'warning', text: 'A quell’ora hai già un altro impegno. Puoi scegliere “Non posso partecipare”.' },
    );
  }

  return (
    <>
      {entry.role === 'da-riconfermare' && a.rescheduledFrom && (
        <p className="mt-3 rounded-xl bg-warning-bg p-3">
          Prima era {formatSlot(a.rescheduledFrom)}. Partecipi anche nel nuovo orario?
        </p>
      )}
      {entry.role === 'partecipo' && (
        <fieldset className="mt-4">
          <legend className="font-bold text-petrolio">Avvisa chi organizza</legend>
          <div className="mt-2 flex flex-wrap gap-3">
            {PARTICIPANT_MESSAGES.map((m) => {
              const on = mine?.messages.includes(m) ?? false;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={on}
                  onClick={() => void toggleMessage(a.id, m)}
                  className={`inline-flex min-h-12 items-center gap-2 rounded-xl border-2 px-4 text-left font-semibold ${
                    on ? 'border-primario bg-primario text-white' : 'border-bordo-forte bg-superficie text-testo hover:bg-sfondo'
                  }`}
                >
                  {on && <Check aria-hidden size={18} />}
                  {MESSAGE_LABELS[m]}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-muted">Sono messaggi già pronti: non ci sono chat private.</p>
        </fieldset>
      )}
      {pending === 'lascia' ? (
        <Confirm
          text={`Confermi che non puoi partecipare a “${a.title}”? Il tuo posto torna libero.`}
          action="Sì, non posso partecipare"
          onNo={() => setPending(null)}
          onYes={() =>
            void leave(a.id).then(() => {
              setPending(null);
              onMessage({ tone: 'info', text: `Hai liberato il tuo posto in “${a.title}”.` });
            })
          }
        />
      ) : (
        <div className="mt-4 flex flex-wrap gap-3">
          {entry.role === 'da-riconfermare' && (
            <Button onClick={() => void onReconfirm()}>
              <Check aria-hidden size={20} /> Partecipo al nuovo orario
            </Button>
          )}
          <Button variant="secondary" onClick={() => setPending('lascia')}>
            Non posso partecipare
          </Button>
        </div>
      )}
    </>
  );
}

export function WeekPage() {
  const personas = useDemo((s) => s.personas);
  const activities = useDemo((s) => s.activities);
  const reports = useDemo((s) => s.reports);
  const current = useDemo((s) => s.currentPersonaId);
  const [message, setMessage] = useState<Message>(null);
  const entries = myActivities({ personas, activities, reports }, current ?? '', new Date());

  return (
    <>
      <PageTitle
        title="La mia settimana"
        intro="Le occasioni per stare insieme nelle prossime settimane: quelle che organizzi e quelle a cui partecipi. Ogni cambiamento richiede la tua conferma."
      />
      <StatusMessage message={message} />
      <AcceptedTicket />

      {entries.length === 0 ? (
        <Card className="mt-4">
          <p>Non hai ancora attività in programma.</p>
          <p className="mt-2">
            <Link to="/portale/esplora" className="font-semibold text-primario underline underline-offset-4">
              Esplora le attività del quartiere
            </Link>{' '}
            oppure{' '}
            <Link to="/portale/proponi" className="font-semibold text-primario underline underline-offset-4">
              proponine una
            </Link>
            .
          </p>
        </Card>
      ) : (
        <ul className="mt-4 space-y-4">
          {entries.map((entry) => (
            <li key={entry.activity.id}>
              <Ticket entry={entry}>
                <div className="mt-3">
                  <ReadAloud text={activitySpeech(entry.activity, [TICKET_STATE[entry.role].label])} />
                </div>
                {entry.role === 'annullata' ? (
                  <p className="mt-3 rounded-xl bg-sfondo p-3">
                    Chi organizza ha annullato questa attività. Non devi fare nulla.
                  </p>
                ) : entry.role === 'organizzo' ? (
                  <OrganizerPanel entry={entry} onMessage={setMessage} />
                ) : (
                  <ParticipantPanel entry={entry} onMessage={setMessage} />
                )}
              </Ticket>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
