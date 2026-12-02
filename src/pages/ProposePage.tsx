import { Check, Plus, Send, Sparkles } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ActivityPreview, PublishCode } from '../agents/activities';
import { findPlace } from '../agents/community';
import type { ActivityScreenCategory } from '../agents/guardian';
import { formatSlot } from '../agents/time';
import { StatusMessage } from '../components/activity';
import { Alert, Button, Card, DemoBadge, PageTitle } from '../components/ui';
import { INTERESTS, interestLabel } from '../data/demo';
import type { SemanticInterest } from '../agents/semantic';
import { fetchSemanticStatus, suggestInterests } from '../services/semantic';
import { useDemo } from '../stores/demo';
import type { CommunityActivity } from '../types/contracts';

const EXAMPLE = {
  title: 'Ripariamo le biciclette insieme',
  description:
    'Vorrei organizzare un laboratorio per recuperare vecchie biciclette con gli attrezzi giusti, condividere quello che so e imparare dagli altri.',
};

const CAPACITIES = [4, 6, 8, 10, 12, 15, 20];

const BLOCKED: Record<Exclude<ActivityScreenCategory, 'consentito'>, string> = {
  emergenza: 'Se c’è un’emergenza chiama subito il 112. Le proposte di attività non sono il canale giusto.',
  clinico:
    'Le proposte non possono parlare di sintomi o malattie. Per dubbi sulla salute rivolgiti al medico o al farmacista. In caso di emergenza chiama il 112.',
  farmaci: 'Le proposte non possono parlare di farmaci. Per dubbi rivolgiti al medico o al farmacista.',
  commerciale: 'SaluteComune non è adatto a promuovere prodotti, marchi o vendite.',
  'dati-personali': 'Non scrivere telefono, email o indirizzi: le attività si organizzano solo dentro SaluteComune.',
  denaro: 'Le attività sono gratuite: togli i riferimenti a soldi, quote o pagamenti.',
  'incontri-personali': 'SaluteComune non è un servizio di incontri: proponi un’attività di gruppo aperta a tutte le persone.',
  'luogo-privato': 'Le attività si svolgono solo in spazi comunitari: non indicare case o indirizzi privati.',
  minori: 'In questo prototipo le attività sono solo per persone adulte.',
};

const PUBLISH_ERRORS: Record<Exclude<PublishCode, 'OK'>, string> = {
  SCHEMA_INVALID: 'Controlla titolo (da 3 a 80 caratteri) e descrizione (da 10 a 300 caratteri).',
  TESTO_NON_AMMESSO: 'Il testo non è ammesso: modificalo e riprova.',
  SPAZIO_NON_VALIDO: 'Lo spazio scelto non è più disponibile: prepara di nuovo la proposta.',
  OVERLAP: 'A quell’ora hai già un altro impegno: scegli un altro orario.',
  PROFILO_ASSENTE: 'Profilo non trovato.',
};

type Ok = Extract<ActivityPreview, { ok: true }>;

/** Suggerimenti AI: separati dalle regole, mai applicati senza un clic esplicito. */
type AiState =
  | { state: 'idle' }
  | { state: 'loading' }
  | { state: 'off' }
  | { state: 'ok'; model: string; items: SemanticInterest[] };

const AI_OFF = 'AI non attiva in questa versione: gli interessi vengono riconosciuti solo con le regole.';

export function ProposePage() {
  const me = useDemo((s) => s.personas.find((p) => p.id === s.currentPersonaId));
  const preview = useDemo((s) => s.preview);
  const publish = useDemo((s) => s.publish);
  const logAiSuggestion = useDemo((s) => s.logAiSuggestion);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [capacity, setCapacity] = useState(8);
  const [recurring, setRecurring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ActivityPreview | null>(null);
  const [interestIds, setInterestIds] = useState<string[]>([]);
  const [slotIndex, setSlotIndex] = useState(0);
  const [published, setPublished] = useState<CommunityActivity | null>(null);
  const [message, setMessage] = useState<{ tone: 'warning'; text: string } | null>(null);
  const reviewRef = useRef<HTMLHeadingElement>(null);
  const [ai, setAi] = useState<AiState>({ state: 'idle' });
  const aiRun = useRef(0);

  /** Chiede i suggerimenti AI senza bloccare né ritardare il percorso a regole. */
  async function askAi(t: string, d: string) {
    const run = ++aiRun.current;
    setAi({ state: 'loading' });
    const status = await fetchSemanticStatus();
    const r = status.available ? await suggestInterests(t, d) : null;
    if (run !== aiRun.current) return;
    if (r?.status === 'ok') {
      setAi({ state: 'ok', model: r.model ?? status.model ?? 'non indicato', items: r.interests });
      void logAiSuggestion(r.interests.length);
    } else {
      setAi({ state: 'off' });
    }
  }

  async function prepare(ids?: string[]) {
    setMessage(null);
    if (title.trim().length < 3 || description.trim().length < 10) {
      setError('Scrivi un titolo (almeno 3 caratteri) e una breve descrizione (almeno 10 caratteri).');
      return;
    }
    const r = await preview({ title: title.trim(), description: description.trim(), capacity, recurring, interestIds: ids });
    if (!r.ok && r.code === 'TESTO_NON_AMMESSO') {
      aiRun.current++;
      setAi({ state: 'idle' });
      setResult(null);
      setError(r.category && r.category !== 'consentito' ? BLOCKED[r.category] : 'Il testo non è ammesso.');
      return;
    }
    setError(null);
    setResult(r);
    setSlotIndex(0);
    if (ids === undefined) {
      setInterestIds(r.ok ? r.activity.interestIds : (r.reading?.interestIds ?? []));
      requestAnimationFrame(() => reviewRef.current?.focus());
      void askAi(title.trim(), description.trim());
    }
  }

  function toggleInterest(id: string) {
    const next = interestIds.includes(id) ? interestIds.filter((x) => x !== id) : [...interestIds, id].slice(0, 5);
    setInterestIds(next);
    if (next.length > 0) void prepare(next);
    else setResult({ ok: false, code: 'SENZA_INTERESSI' });
  }

  async function onPublish(r: Ok) {
    const slots = [r.activity.slot, ...r.activity.alternatives];
    const chosen = slots[slotIndex] ?? r.activity.slot;
    const activity: CommunityActivity = { ...r.activity, slot: chosen, alternatives: slots.filter((s) => s !== chosen) };
    const code = await publish(activity);
    if (code === 'OK') {
      setPublished(activity);
      setResult(null);
    } else {
      setMessage({ tone: 'warning', text: PUBLISH_ERRORS[code] });
    }
  }

  function restart() {
    setPublished(null);
    setResult(null);
    setTitle('');
    setDescription('');
    setInterestIds([]);
    aiRun.current++;
    setAi({ state: 'idle' });
  }

  if (!me) return null;

  if (published) {
    const place = findPlace(published.placeId);
    return (
      <>
        <PageTitle title="Proponi" />
        <div role="status" aria-live="polite">
          <Alert tone="success">
            <p className="font-bold">Proposta pubblicata: “{published.title}”.</p>
            <p className="mt-1">
              {formatSlot(published.slot)} · {place?.name}. Le persone interessate la vedranno in Esplora e sceglieranno
              loro se partecipare: nessuno viene iscritto in automatico.
            </p>
          </Alert>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link to="/portale/settimana" className="inline-flex min-h-12 items-center rounded-xl bg-primario px-5 font-semibold text-white hover:bg-primario-scuro">
            Vai a La mia settimana
          </Link>
          <Button variant="secondary" onClick={restart}>
            Proponi un’altra attività
          </Button>
        </div>
      </>
    );
  }

  const ok = result?.ok ? result : null;
  const slots = ok ? [ok.activity.slot, ...ok.activity.alternatives] : [];
  const place = ok ? findPlace(ok.activity.placeId) : undefined;
  const recognized = new Map((result && 'reading' in result && result.reading ? result.reading.matches : []).map((m) => [m.interestId, m.word]));
  // Si mostrano solo i suggerimenti che le regole non hanno già riconosciuto.
  const aiItems = ai.state === 'ok' ? ai.items.filter((i) => !recognized.has(i.id)) : [];
  const aiMessage =
    ai.state === 'loading'
      ? 'Sto chiedendo suggerimenti all’AI…'
      : ai.state === 'off'
        ? AI_OFF
        : ai.state === 'ok'
          ? aiItems.length === 0
            ? 'L’AI non suggerisce altri interessi oltre a quelli riconosciuti con le regole.'
            : `L’AI suggerisce ${aiItems.length === 1 ? '1 interesse' : `${aiItems.length} interessi`} da confermare.`
          : '';

  return (
    <>
      <PageTitle
        title="Proponi"
        intro="Le iniziative nascono dalle persone. Trasforma una passione in un’attività da fare insieme: SaluteComune cerca uno spazio di quartiere e un orario adatto; pubblichi solo tu, quando confermi."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void prepare();
        }}
        noValidate
      >
        <Card>
          {me.id === 'giovanni' && (
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                onClick={() => {
                  setTitle(EXAMPLE.title);
                  setDescription(EXAMPLE.description);
                  setRecurring(true);
                  setError(null);
                }}
              >
                <Sparkles aria-hidden size={20} /> Compila con l’esempio
              </Button>
              <DemoBadge>Testo dimostrativo</DemoBadge>
            </div>
          )}
          <div className="space-y-5">
            <div>
              <label htmlFor="titolo" className="block text-lg font-bold text-petrolio">
                Cosa ti piacerebbe fare insieme ad altre persone?
              </label>
              <p id="titolo-aiuto" className="text-muted">
                Un titolo breve, per esempio “Leggiamo poesie ad alta voce”.
              </p>
              <input
                id="titolo"
                value={title}
                maxLength={80}
                onChange={(e) => setTitle(e.target.value)}
                aria-describedby="titolo-aiuto"
                className="mt-2 min-h-12 w-full rounded-xl border-2 border-bordo-forte bg-superficie px-4 text-lg"
              />
            </div>
            <div>
              <label htmlFor="descrizione" className="block text-lg font-bold text-petrolio">
                Racconta in poche righe
              </label>
              <p id="descrizione-aiuto" className="text-muted">
                Cosa farete e cosa puoi condividere. Non scrivere dati personali, indirizzi o temi di salute.{' '}
                {description.length}/300 caratteri.
              </p>
              <textarea
                id="descrizione"
                value={description}
                maxLength={300}
                rows={4}
                onChange={(e) => setDescription(e.target.value)}
                aria-describedby="descrizione-aiuto"
                className="mt-2 w-full rounded-xl border-2 border-bordo-forte bg-superficie px-4 py-3 text-lg"
              />
            </div>
            <div className="flex flex-wrap gap-6">
              <div>
                <label htmlFor="posti" className="block font-bold text-petrolio">
                  Posti in tutto, compreso il tuo
                </label>
                <select
                  id="posti"
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  className="mt-2 min-h-12 rounded-xl border-2 border-bordo-forte bg-superficie px-4 text-lg"
                >
                  {CAPACITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex min-h-12 cursor-pointer items-center gap-3 self-end font-semibold">
                <input
                  type="checkbox"
                  checked={recurring}
                  onChange={(e) => setRecurring(e.target.checked)}
                  className="h-6 w-6 shrink-0 accent-[var(--color-primario)]"
                />
                Mi piacerebbe ripeterla ogni settimana
              </label>
            </div>
          </div>
          <div role="alert" className="mt-4">
            {error && <Alert tone="warning">{error}</Alert>}
          </div>
          <Button type="submit" className="mt-4">
            Prepara la proposta
          </Button>
        </Card>
      </form>

      {result && (
        <section aria-labelledby="anteprima" className="mt-6">
          <h2 id="anteprima" ref={reviewRef} tabIndex={-1} className="text-2xl font-bold text-petrolio">
            Controlla prima di pubblicare
          </h2>
          <p className="mt-1 text-muted">Niente è ancora visibile ad altre persone.</p>

          <Card className="mt-3">
            <fieldset>
              <legend className="text-lg font-bold text-petrolio">Di cosa parla la tua attività</legend>
              <p className="text-muted">
                Li abbiamo riconosciuti dalle parole che hai scritto, con regole semplici. Correggi pure: al massimo 5.
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                {INTERESTS.map((i) => {
                  const on = interestIds.includes(i.id);
                  const word = recognized.get(i.id);
                  return (
                    <button
                      key={i.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleInterest(i.id)}
                      className={`inline-flex min-h-12 items-center gap-2 rounded-full border-2 px-4 font-semibold ${
                        on ? 'border-primario bg-primario text-white' : 'border-bordo-forte bg-superficie text-testo hover:bg-sfondo'
                      }`}
                    >
                      {on && <Check aria-hidden size={18} />}
                      {i.label}
                      {word && <span className="font-normal">(da “{word}”)</span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <section aria-labelledby="suggeriti-ai" className="mt-6 border-t border-bordo pt-5">
              <h3 id="suggeriti-ai" className="text-lg font-bold text-petrolio">
                Suggeriti dall’AI
              </h3>
              {ai.state === 'ok' && <p className="text-muted">AI cloud · modello {ai.model} · da confermare</p>}
              <p role="status" aria-live="polite" className="mt-1">
                {aiMessage}
              </p>
              {aiItems.length > 0 && (
                <ul className="mt-3 space-y-3">
                  {aiItems.map((item) => {
                    const added = interestIds.includes(item.id);
                    const full = !added && interestIds.length >= 5;
                    return (
                      <li key={item.id} className="flex flex-wrap items-center gap-3">
                        <span>
                          <span className="font-semibold">{interestLabel(item.id)}</span> da «{item.evidence}»
                        </span>
                        <button
                          type="button"
                          aria-disabled={added || full}
                          onClick={() => {
                            if (!added && !full) toggleInterest(item.id);
                          }}
                          className={`inline-flex min-h-12 min-w-12 items-center gap-2 rounded-full border-2 px-4 font-semibold ${
                            added
                              ? 'border-primario bg-primario text-white'
                              : full
                                ? 'cursor-not-allowed border-bordo bg-superficie text-muted'
                                : 'border-bordo-forte bg-superficie text-testo hover:bg-sfondo'
                          }`}
                        >
                          {added ? <Check aria-hidden size={18} /> : <Plus aria-hidden size={18} />}
                          {added ? 'Aggiunto' : 'Aggiungi'}
                          <span className="sr-only"> {interestLabel(item.id)}</span>
                        </button>
                        {full && <span className="text-muted">Hai già 5 interessi: togline uno per aggiungerlo.</span>}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </Card>

          {!result.ok && result.code === 'SENZA_INTERESSI' && (
            <div className="mt-4">
              <Alert tone="info">Scegli almeno un interesse qui sopra: così troviamo lo spazio e l’orario adatti.</Alert>
            </div>
          )}
          {!result.ok && result.code === 'NESSUNO_SPAZIO' && (
            <div className="mt-4">
              <Alert tone="warning">Non c’è uno spazio comunitario adatto per tanti posti: prova con meno posti.</Alert>
            </div>
          )}
          {!result.ok && result.code === 'NESSUN_ORARIO' && (
            <div className="mt-4">
              <Alert tone="warning">
                Nelle prossime tre settimane non c’è un orario comune tra i tuoi orari e l’apertura dello spazio.{' '}
                <Link to="/portale/interessi" className="font-semibold underline underline-offset-4">
                  Controlla quando sei disponibile
                </Link>
                .
              </Alert>
            </div>
          )}

          {ok && (
            <Card className="mt-4">
              <h3 className="text-lg font-bold text-petrolio">Spazio proposto</h3>
              <p className="mt-1 font-semibold">{place?.name}</p>
              <p className="text-muted">
                {place?.accessibility} · fino a {place?.capacity} persone
              </p>

              <fieldset className="mt-5">
                <legend className="text-lg font-bold text-petrolio">Orario</legend>
                <div className="mt-2 space-y-2">
                  {slots.map((slot, i) => (
                    <label key={slot.start} className="flex min-h-12 cursor-pointer items-center gap-3">
                      <input
                        type="radio"
                        name="orario"
                        checked={slotIndex === i}
                        onChange={() => setSlotIndex(i)}
                        className="h-6 w-6 shrink-0 accent-[var(--color-primario)]"
                      />
                      <span>
                        {formatSlot(slot)}
                        {i === 0 && <span className="font-semibold text-primario"> · consigliato</span>}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <p className="mt-5 rounded-xl bg-success-bg p-4">
                {ok.compatibleCount === 0
                  ? 'Per ora nessuna persona iscritta ha indicato questi interessi: la proposta resterà visibile a tutte le persone in Esplora.'
                  : `${ok.compatibleCount === 1 ? '1 persona iscritta ha' : `${ok.compatibleCount} persone iscritte hanno`} interessi compatibili; ${ok.freeCount} ${ok.freeCount === 1 ? 'è libera' : 'sono libere'} nell’orario consigliato. Non vedrai i loro nomi: saranno loro a scegliere se partecipare.`}
              </p>

              <StatusMessage message={message} />
              <div className="mt-4 flex flex-wrap gap-3">
                <Button onClick={() => void onPublish(ok)}>
                  <Send aria-hidden size={20} /> Pubblica la proposta
                </Button>
                <Button variant="ghost" onClick={() => setResult(null)}>
                  Modifica il testo
                </Button>
              </div>
            </Card>
          )}
        </section>
      )}
    </>
  );
}
