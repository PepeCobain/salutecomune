import { MapPin, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { findActivity, findPlace } from '../agents/community';
import { formatSlot } from '../agents/time';
import { ProposalCard } from '../components/ProposalCard';
import { Alert, Button, Card, PageTitle } from '../components/ui';
import { useDemo } from '../stores/demo';

export function AgendaPage() {
  const personas = useDemo((s) => s.personas);
  const current = useDemo((s) => s.currentPersonaId);
  const proposals = useDemo((s) => s.proposals);
  const reschedule = useDemo((s) => s.reschedule);
  const [message, setMessage] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);

  const mine = proposals.filter((p) => current && p.participantIds.includes(current));
  const confirmed = mine
    .filter((p) => p.status === 'confermata')
    .sort((a, b) => a.slot.start.localeCompare(b.slot.start));
  const cancelled = mine.filter((p) => p.status === 'annullata');
  const toConfirm = mine.filter((p) => p.status === 'proposta' && p.replacesProposalId);

  async function onReschedule(id: string) {
    const ok = await reschedule(id);
    setMessage(
      ok
        ? {
            tone: 'success',
            text: 'Appuntamento annullato. Qui sotto trovi un nuovo orario: accettalo se ti va bene.',
          }
        : { tone: 'warning', text: 'Appuntamento annullato. Non ci sono altri orari liberi nelle prossime tre settimane.' },
    );
  }

  return (
    <>
      <PageTitle title="I miei appuntamenti" intro="Gli incontri che hai accettato. Puoi cambiare orario quando vuoi." />
      <div role="status" aria-live="polite">
        {message && (
          <Alert tone={message.tone}>
            {message.text}
          </Alert>
        )}
      </div>

      {toConfirm.length > 0 && (
        <section className="mt-4" aria-labelledby="da-confermare">
          <h2 id="da-confermare" className="text-2xl font-bold text-petrolio">
            Nuovo orario da accettare
          </h2>
          <ul className="mt-3 space-y-4">
            {toConfirm.map((p) => (
              <li key={p.id}>
                <ProposalCard p={p} headingLevel="h3" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {confirmed.length === 0 ? (
        <Card className="mt-4">
          <p>Non hai ancora appuntamenti.</p>
          <Link to="/portale/rete" className="mt-2 inline-block font-semibold text-primario underline underline-offset-4">
            Incontra persone
          </Link>
        </Card>
      ) : (
        <ul className="mt-4 space-y-4">
          {confirmed.map((p) => {
            const other = personas.find((x) => x.id === p.participantIds.find((id) => id !== current));
            return (
              <li key={p.id}>
                <Card>
                  <p className="text-sm font-bold uppercase tracking-wide text-primario">Confermato</p>
                  <h2 className="mt-1 text-xl font-bold text-petrolio">{findActivity(p.activityId)?.title}</h2>
                  <p className="mt-1 text-lg font-semibold">{formatSlot(p.slot)}</p>
                  <p className="mt-1">Con {other?.name} (profilo dimostrativo)</p>
                  <p className="mt-1 flex items-center gap-2 text-muted">
                    <MapPin aria-hidden size={18} /> {findPlace(p.placeId)?.name}
                  </p>
                  <Button variant="secondary" className="mt-4" onClick={() => void onReschedule(p.id)}>
                    <RefreshCw aria-hidden size={20} /> Non posso più: scegli un altro orario
                  </Button>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {cancelled.length > 0 && (
        <section className="mt-8" aria-labelledby="annullate">
          <h2 id="annullate" className="text-xl font-bold text-petrolio">
            Annullati
          </h2>
          <ul className="mt-2 space-y-2 text-muted">
            {cancelled.map((p) => (
              <li key={p.id}>
                <s>{findActivity(p.activityId)?.title}</s> — {formatSlot(p.slot)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
