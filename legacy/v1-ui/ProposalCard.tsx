import { Check, Clock, MapPin, X } from 'lucide-react';
import { useState } from 'react';
import { findActivity, findPlace } from '../agents/community';
import { formatSlot } from '../agents/time';
import { useDemo } from '../stores/demo';
import type { Proposal } from '../types/contracts';
import { Alert, Button, Card, DemoBadge } from './ui';

const CONFIRM_MESSAGES: Record<string, string> = {
  OVERLAP: 'A quest’ora hai già un altro appuntamento. Scegli un’altra proposta.',
  NOT_PROPOSED: 'Questa proposta non è più valida.',
  UNKNOWN_PARTICIPANT: 'L’altra persona non è più disponibile.',
  SAME_PARTICIPANT: 'La proposta non è valida.',
  SCHEMA_INVALID: 'La proposta non è valida.',
  NOT_FOUND: 'Proposta non trovata.',
};

export function ProposalCard({ p, headingLevel = 'h2' }: { p: Proposal; headingLevel?: 'h2' | 'h3' }) {
  const personas = useDemo((s) => s.personas);
  const current = useDemo((s) => s.currentPersonaId);
  const confirm = useDemo((s) => s.confirm);
  const decline = useDemo((s) => s.decline);
  const [error, setError] = useState<string | null>(null);
  const other = personas.find((x) => x.id === p.participantIds.find((id) => id !== current));
  const activity = findActivity(p.activityId);
  const place = findPlace(p.placeId);
  const Heading = headingLevel;

  async function onConfirm() {
    const code = await confirm(p.id);
    setError(code === 'OK' ? null : (CONFIRM_MESSAGES[code] ?? 'Non è stato possibile confermare. Riprova.'));
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2">
        <Heading className="text-xl font-bold text-petrolio">
          {activity?.title} con {other?.name}, {other?.age} anni
        </Heading>
        <DemoBadge>{p.replacesProposalId ? 'Nuovo orario' : 'Proposta'}</DemoBadge>
      </div>
      <p className="mt-2 text-testo">{activity?.description}</p>

      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="flex items-start gap-2">
          <Clock aria-hidden className="mt-1 shrink-0 text-primario" size={20} />
          <div>
            <dt className="font-bold">Quando</dt>
            <dd>{formatSlot(p.slot)}</dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <MapPin aria-hidden className="mt-1 shrink-0 text-primario" size={20} />
          <div>
            <dt className="font-bold">Dove</dt>
            <dd>
              {place?.name}
              <span className="block text-muted">{place?.accessibility}</span>
            </dd>
          </div>
        </div>
      </dl>

      <h4 className="mt-4 font-bold">Perché ve lo proponiamo</h4>
      <ul className="mt-1 list-disc space-y-1 pl-6">
        {p.reciprocalReasons.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>

      {p.alternatives.length > 0 && (
        <details className="mt-3">
          <summary className="inline-flex min-h-12 cursor-pointer items-center font-semibold text-primario underline underline-offset-4">
            Vedi altri orari possibili
          </summary>
          <ul className="mt-1 list-disc space-y-1 pl-6">
            {p.alternatives.map((a) => (
              <li key={a.start}>{formatSlot(a)}</li>
            ))}
          </ul>
        </details>
      )}

      {error && (
        <div className="mt-4" role="alert">
          <Alert tone="danger">{error}</Alert>
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        <Button onClick={() => void onConfirm()}>
          <Check aria-hidden size={20} /> Accetto: aggiungi ai miei appuntamenti
        </Button>
        <Button variant="secondary" onClick={() => void decline(p.id)}>
          <X aria-hidden size={20} /> Non ora
        </Button>
      </div>
      <p className="mt-3 text-muted">Nulla viene fissato senza la tua conferma.</p>
    </Card>
  );
}
