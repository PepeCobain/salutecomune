import { Check } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import type { Suggestion } from '../agents/activities';
import type { JoinCode } from '../agents/guardian';
import { formatSlot } from '../agents/time';
import { interestLabel, skillLabel } from '../data/demo';
import { useDemo } from '../stores/demo';
import type { CommunityActivity } from '../types/contracts';
import { Button } from './ui';

export type Message = { tone: 'success' | 'warning' | 'danger' | 'info'; text: string } | null;

export const JOIN_ERRORS: Record<Exclude<JoinCode, 'OK'> | 'NOT_FOUND', string> = {
  SCHEMA_INVALID: 'Non è stato possibile registrare la partecipazione.',
  NOT_OPEN: "L'attività non è più aperta.",
  UNKNOWN_PERSON: 'Profilo non trovato.',
  IS_ORGANIZER: 'Sei tu a organizzare questa attività.',
  ALREADY_JOINED: 'Partecipi già a questa attività.',
  NOT_ADULT: 'In questo prototipo le attività sono solo per persone adulte.',
  PAST: "L'attività è già iniziata.",
  FULL: 'Non ci sono più posti liberi.',
  OVERLAP: 'A quell’ora hai già un altro impegno: controlla La mia settimana.',
  NOT_FOUND: 'Attività non trovata.',
};

/** Motivi del suggerimento: solo interessi e competenze, gli stessi attributi che il motore usa davvero. */
export function suggestionReasons(s: Suggestion): string[] {
  const out: string[] = [];
  if (s.sharedInterests.length) out.push(`Ti interessa: ${s.sharedInterests.map(interestLabel).join(', ')}`);
  if (s.canLearn.length) out.push(`Potresti imparare: ${s.canLearn.map(skillLabel).join(', ')}`);
  if (s.canHelp.length) out.push(`Puoi dare una mano con: ${s.canHelp.map(skillLabel).join(', ')}`);
  return out;
}

/** Spiega il suggerimento usando solo gli attributi che il motore usa davvero (vedi src/data/transparency.ts). */
export function WhySuggested({ s, why, label }: { s: Suggestion; why: string[]; label?: string }) {
  const items = [...why];
  if (s.sameNeighborhood) items.push('Si svolge nel tuo quartiere, in uno spazio comunitario');
  return (
    <details className="mt-3 rounded-xl border border-bordo bg-sfondo p-3" open={why.length > 0}>
      <summary className="flex min-h-12 cursor-pointer items-center font-bold text-petrolio">
        {label ?? (why.length > 0 ? 'Perché ti suggeriamo questa attività?' : 'Perché la vedi')}
      </summary>
      {why.length === 0 && <p className="mt-1">Non ha interessi in comune con i tuoi: la vedi perché è aperta a tutte le persone.</p>}
      <ul className="mt-1 space-y-1">
        {items.map((w) => (
          <li key={w} className="flex items-start gap-2 font-semibold text-primario">
            <Check aria-hidden size={20} className="mt-1 shrink-0" /> {w}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-muted">
        Regole verificabili: l’AI non sceglie i suggerimenti. Contano interessi, competenze e quartiere. Non usiamo età, genere,
        aspetto, religione o dati sanitari. Le sovrapposizioni con i tuoi impegni si controllano quando confermi.
      </p>
    </details>
  );
}

/** Passo di conferma esplicita prima dell'adesione: lo stesso in Esplora e in "Oggi per te". */
export function JoinConfirm({
  activity,
  onDone,
  onCancel,
}: {
  activity: CommunityActivity;
  onDone: (code: JoinCode | 'NOT_FOUND', message: Message) => void;
  onCancel: () => void;
}) {
  const join = useDemo((st) => st.join);
  const boxRef = useRef<HTMLDivElement>(null);
  const questionId = useId();

  // Il pulsante "Partecipo" sparisce quando compare la conferma: il focus va sulla domanda,
  // così da tastiera il Tab successivo è "Sì, partecipo" e lo screen reader legge la domanda.
  useEffect(() => {
    boxRef.current?.focus();
  }, []);

  async function onJoin() {
    const code = await join(activity.id);
    onDone(
      code,
      code === 'OK'
        ? { tone: 'success', text: `Partecipi a “${activity.title}”. La trovi in La mia settimana.` }
        : { tone: 'warning', text: JOIN_ERRORS[code] },
    );
  }

  return (
    <div
      ref={boxRef}
      tabIndex={-1}
      role="group"
      aria-labelledby={questionId}
      className="mt-4 rounded-xl border-2 border-primario bg-success-bg p-4"
    >
      <p id={questionId} className="font-semibold">
        Confermi la partecipazione a “{activity.title}”, {formatSlot(activity.slot)}?
      </p>
      <p className="mt-1 text-muted">Puoi sempre cambiare idea da La mia settimana.</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button onClick={() => void onJoin()}>Sì, partecipo</Button>
        <Button variant="ghost" onClick={onCancel}>
          Annulla
        </Button>
      </div>
    </div>
  );
}
