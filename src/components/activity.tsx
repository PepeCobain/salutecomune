import { Flag, MapPin, Square, Users, Volume2 } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { findPlace } from '../agents/community';
import { seatsTaken } from '../agents/guardian';
import { formatSlot } from '../agents/time';
import { interestLabel } from '../data/demo';
import { useDemo } from '../stores/demo';
import type { CommunityActivity, ReportReason, StructuredMessage } from '../types/contracts';
import { Alert, Button } from './ui';

export const MESSAGE_LABELS: Record<StructuredMessage, string> = {
  'porto-materiale': 'Posso portare del materiale',
  'chiedo-informazioni': "Vorrei chiedere informazioni all'organizzatore",
  'altro-orario': 'Propongo un altro orario',
};

export function organizerName(activity: CommunityActivity): string {
  return useDemo.getState().personas.find((p) => p.id === activity.organizerId)?.name ?? 'una persona del quartiere';
}

export function freeSeatsText(activity: CommunityActivity): string {
  const free = Math.max(0, activity.capacity - seatsTaken(activity));
  if (free === 0) return `Completo (${activity.capacity} posti)`;
  return free === 1 ? `1 posto libero su ${activity.capacity}` : `${free} posti liberi su ${activity.capacity}`;
}

/** Testo letto da "Ascolta": le stesse informazioni della scheda, nello stesso ordine. */
export function activitySpeech(activity: CommunityActivity, extra: string[] = []): string {
  const place = findPlace(activity.placeId);
  return [
    activity.title,
    `Proposta da ${organizerName(activity)}.`,
    activity.description,
    `${formatSlot(activity.slot)}.`,
    place ? `${place.name.replace(' (DEMO)', '')}. ${place.accessibility}.` : '',
    `${freeSeatsText(activity)}.`,
    ...extra,
  ]
    .filter(Boolean)
    .join(' ');
}

const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

/**
 * Lettura vocale su richiesta con la sintesi vocale del browser (it-IT).
 * Non registra e non trasmette la voce di nessuno. Usa solo voci installate sul dispositivo (`localService`):
 * alcune voci del browser sono servizi di rete, e con quelle il testo uscirebbe dal dispositivo.
 * Se il browser non supporta la sintesi il pulsante non appare.
 */
export function ReadAloud({ text, label = 'Ascolta' }: { text: string; label?: string }) {
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!canSpeak()) return;
    const synth = window.speechSynthesis;
    const load = () => synth.getVoices();
    load();
    synth.addEventListener?.('voiceschanged', load);
    return () => {
      synth.removeEventListener?.('voiceschanged', load);
      synth.cancel();
    };
  }, []);
  if (!canSpeak()) return null;

  function toggle() {
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'it-IT';
    u.rate = 0.95;
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith('it') && v.localService);
    if (!voice) {
      setNotice('Su questo dispositivo non c’è una voce italiana installata. Per non inviare il testo a servizi esterni, la lettura non parte.');
      return;
    }
    setNotice(null);
    u.voice = voice;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(u);
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <Button variant="secondary" onClick={toggle} aria-pressed={speaking}>
        {speaking ? <Square aria-hidden size={20} /> : <Volume2 aria-hidden size={20} />}
        {speaking ? 'Ferma la lettura' : label}
      </Button>
      <span role="status" className="text-sm text-muted">
        {notice}
      </span>
    </span>
  );
}

export function InterestTags({ ids }: { ids: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Interessi">
      {ids.map((id) => (
        <li key={id} className="rounded-full border border-bordo-forte bg-sfondo px-3 py-1 text-sm font-semibold">
          {interestLabel(id)}
        </li>
      ))}
    </ul>
  );
}

/** Quando, dove, posti e chi propone: le stesse righe in Esplora e in La mia settimana. */
export function ActivityFacts({ activity }: { activity: CommunityActivity }) {
  const place = findPlace(activity.placeId);
  return (
    <div className="mt-2 space-y-1">
      <p className="text-lg font-semibold">{formatSlot(activity.slot)}</p>
      <p className="flex items-start gap-2">
        <MapPin aria-hidden size={18} className="mt-1 shrink-0 text-primario" />
        <span>
          {place?.name}
          <span className="block text-muted">{place?.accessibility}</span>
        </span>
      </p>
      <p className="flex items-center gap-2">
        <Users aria-hidden size={18} className="shrink-0 text-primario" />
        {freeSeatsText(activity)} · proposta da {organizerName(activity)} (profilo dimostrativo)
      </p>
    </div>
  );
}

const REASONS: { value: ReportReason; label: string }[] = [
  { value: 'comportamento', label: 'Comportamento non rispettoso' },
  { value: 'denaro', label: 'Richiesta di soldi o di dati personali' },
  { value: 'contenuto', label: 'Contenuto non adatto' },
  { value: 'altro', label: 'Altro problema' },
];

/** Segnalazione con conferma esplicita. Va alla moderazione umana; nella demo non c'è un moderatore reale. */
export function ReportPanel({ activity, onClose }: { activity: CommunityActivity; onClose: (sent: boolean) => void }) {
  const report = useDemo((s) => s.report);
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [hide, setHide] = useState(false);
  const [error, setError] = useState(false);
  const id = useId();

  async function send() {
    if (!reason) {
      setError(true);
      return;
    }
    const ok = await report(activity.id, reason, hide);
    onClose(ok);
  }

  return (
    <div className="mt-4 rounded-xl border-2 border-bordo-forte bg-sfondo p-4">
      <fieldset aria-describedby={error ? `${id}-err` : undefined}>
        <legend className="text-lg font-bold text-petrolio">Segnala un problema su “{activity.title}”</legend>
        <div className="mt-2 space-y-2">
          {REASONS.map((r) => (
            <label key={r.value} className="flex min-h-12 cursor-pointer items-center gap-3">
              <input
                type="radio"
                name={`${id}-reason`}
                value={r.value}
                checked={reason === r.value}
                onChange={() => {
                  setReason(r.value);
                  setError(false);
                }}
                className="h-6 w-6 shrink-0 accent-[var(--color-primario)]"
              />
              {r.label}
            </label>
          ))}
        </div>
      </fieldset>
      {error && (
        <p id={`${id}-err`} className="mt-2 font-semibold text-danger">
          Scegli un motivo per inviare la segnalazione.
        </p>
      )}
      <label className="mt-3 flex min-h-12 cursor-pointer items-center gap-3">
        <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} className="h-6 w-6 shrink-0 accent-[var(--color-primario)]" />
        Non mostrarmi più le attività di {organizerName(activity)}
      </label>
      <p className="mt-2 text-muted">
        La segnalazione resta in attesa di moderazione umana. In questa demo non c&apos;è un moderatore reale. In caso di
        pericolo chiama il 112.
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button variant="danger" onClick={() => void send()}>
          <Flag aria-hidden size={20} /> Invia la segnalazione
        </Button>
        <Button variant="ghost" onClick={() => onClose(false)}>
          Annulla
        </Button>
      </div>
    </div>
  );
}

/** Messaggio di esito di un'azione, annunciato agli screen reader. */
export function StatusMessage({ message }: { message: { tone: 'success' | 'warning' | 'danger' | 'info'; text: string } | null }) {
  return (
    <div role="status" aria-live="polite">
      {message && <Alert tone={message.tone}>{message.text}</Alert>}
    </div>
  );
}
