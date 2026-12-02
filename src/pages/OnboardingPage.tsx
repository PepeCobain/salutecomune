import { Check, Info, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/Brand';
import { Button } from '../components/ui';
import { usePageTitle } from '../components/usePageTitle';
import { INTERESTS, SKILLS, interestLabel, skillLabel } from '../data/demo';
import { db } from '../services/db';
import { useDemo } from '../stores/demo';
import { PersonaSchema, type Persona } from '../types/contracts';

/**
 * Onboarding (bozza v2) collegato al modello Persona esistente: nessun campo nuovo nel backend.
 * Interessi, competenze, quartiere e fasce orarie usano gli stessi id dei moduli di abbinamento.
 * Nessun dato sanitario. Il profilo resta su questo dispositivo (IndexedDB), come il resto della demo.
 */
const FASCE = [
  { id: 'mattina', label: 'Mattina', hint: '8–13', windows: [1, 2, 3, 4, 5].map((d) => ({ weekday: d, startHour: 8, endHour: 13 })) },
  { id: 'pomeriggio', label: 'Pomeriggio', hint: '13–19', windows: [1, 2, 3, 4, 5].map((d) => ({ weekday: d, startHour: 13, endHour: 19 })) },
  { id: 'sera', label: 'Sera', hint: '19–22', windows: [1, 2, 3, 4, 5].map((d) => ({ weekday: d, startHour: 19, endHour: 22 })) },
  { id: 'weekend', label: 'Weekend', hint: 'sab e dom', windows: [6, 0].map((d) => ({ weekday: d, startHour: 10, endHour: 18 })) },
];
const MODES: { id: Persona['preferredMode']; label: string }[] = [
  { id: 'presenza', label: 'Di persona' },
  { id: 'entrambi', label: 'Di persona o in videochiamata' },
  { id: 'online', label: 'Solo in videochiamata' },
];

function Chips<T extends string>({
  items,
  selected,
  onToggle,
  label,
}: {
  items: { id: T; label: string; hint?: string }[];
  selected: T[];
  onToggle: (id: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="mt-5 flex flex-wrap gap-3">
      {items.map((i) => {
        const on = selected.includes(i.id);
        return (
          <button
            key={i.id}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(i.id)}
            className={`inline-flex min-h-[56px] items-center gap-2 rounded-full border-2 px-4 text-lg font-semibold ${
              on ? 'border-primario bg-success-bg text-primario' : 'border-bordo-forte bg-superficie text-testo hover:bg-sfondo'
            }`}
          >
            {on && <Check aria-hidden size={20} />}
            {i.label}
            {i.hint && <span className="text-base font-normal text-muted">{i.hint}</span>}
          </button>
        );
      })}
    </div>
  );
}

function Why({ children, icon: Icon = Info }: { children: React.ReactNode; icon?: typeof Info }) {
  return (
    <p className="mt-5 flex gap-3 rounded-xl bg-civico-bg p-4 text-civico">
      <Icon aria-hidden className="mt-0.5 shrink-0" size={20} />
      <span>{children}</span>
    </p>
  );
}

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function OnboardingPage() {
  usePageTitle('Benvenuto');
  const navigate = useNavigate();
  const personas = useDemo((s) => s.personas);
  const selectPersona = useDemo((s) => s.selectPersona);
  const neighborhoods = [...new Set(personas.map((p) => p.neighborhood))];

  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [offers, setOffers] = useState<string[]>([]);
  const [seeks, setSeeks] = useState<string[]>([]);
  const [neighborhood, setNeighborhood] = useState(neighborhoods[0] ?? 'Quartiere Fiume (DEMO)');
  const [mode, setMode] = useState<Persona['preferredMode']>('presenza');
  const [fasce, setFasce] = useState<string[]>([]);
  const [adult, setAdult] = useState(false);
  const [error, setError] = useState('');

  async function tryAnna() {
    await selectPersona('anna');
    navigate('/portale');
  }

  async function finish() {
    const availability = FASCE.filter((f) => fasce.includes(f.id)).flatMap((f) => f.windows);
    const candidate = {
      id: `utente-${Date.now()}`,
      name: name.trim() || 'Ospite',
      // Il modello attuale richiede l'età: l'onboarding chiede solo la conferma della maggiore età.
      age: 18,
      description: 'Profilo creato con il percorso di benvenuto.',
      offers,
      seeks,
      interests,
      availability: availability.length ? availability : (FASCE[1]?.windows ?? []),
      preferredMode: mode,
      neighborhood,
      // Non compare tra i profili dimostrativi della pagina di accesso.
      selectable: false,
    };
    const parsed = PersonaSchema.safeParse(candidate);
    if (!parsed.success) {
      setError('Qualcosa non torna nei dati. Puoi provare con il profilo di Anna.');
      return;
    }
    try {
      await db.personas.put(parsed.data);
    } catch {
      /* Senza IndexedDB il profilo vale solo per questa sessione. */
    }
    useDemo.setState((s) => ({ personas: [...s.personas.filter((p) => p.id !== parsed.data.id), parsed.data] }));
    await selectPersona(parsed.data.id);
    navigate('/portale');
  }

  const steps = [
    <>
      <h1 className="text-3xl font-bold text-petrolio sm:text-4xl">Piacere di conoscerti!</h1>
      <p className="mt-2 text-xl text-muted">Come ti piace che ti chiamino?</p>
      <label className="sr-only" htmlFor="nm">
        Nome
      </label>
      <input
        id="nm"
        autoComplete="given-name"
        maxLength={30}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Es. Anna"
        className="mt-5 block min-h-[56px] w-full rounded-xl border-2 border-bordo-forte bg-superficie px-4 text-xl"
      />
      <Why>Va benissimo anche un soprannome. Ti chiediamo solo l’essenziale e puoi cambiare tutto quando vuoi.</Why>
    </>,
    <>
      <h1 className="text-3xl font-bold text-petrolio sm:text-4xl">Cosa ti fa stare bene?</h1>
      <p className="mt-2 text-xl text-muted">Scegli una o più cose. Non ci sono risposte sbagliate.</p>
      <Chips label="Interessi" items={INTERESTS.map((i) => ({ id: i.id, label: i.label }))} selected={interests} onToggle={(id) => setInterests((l) => toggle(l, id))} />
    </>,
    <>
      <h1 className="text-3xl font-bold text-petrolio sm:text-4xl">Cosa offro</h1>
      <p className="mt-2 text-xl text-muted">Una ricetta, un mestiere, una passione da raccontare.</p>
      <Chips label="Cosa offro" items={SKILLS.map((s) => ({ id: s.id, label: s.label }))} selected={offers} onToggle={(id) => setOffers((l) => toggle(l, id))} />
      <Why>Se ora non ti viene in mente niente, va benissimo: partecipare non obbliga a insegnare nulla.</Why>
    </>,
    <>
      <h1 className="text-3xl font-bold text-petrolio sm:text-4xl">Cosa vorrei scoprire</h1>
      <p className="mt-2 text-xl text-muted">Qualcosa che ti incuriosisce e che qualcuno del quartiere sa fare.</p>
      <Chips label="Cosa vorrei scoprire" items={SKILLS.map((s) => ({ id: s.id, label: s.label }))} selected={seeks} onToggle={(id) => setSeeks((l) => toggle(l, id))} />
    </>,
    <>
      <h1 className="text-3xl font-bold text-petrolio sm:text-4xl">Dove e come?</h1>
      <p className="mt-2 text-xl text-muted">Così ti suggeriamo cose vicino a te.</p>
      <Chips label="Quartiere" items={neighborhoods.map((n) => ({ id: n, label: n }))} selected={[neighborhood]} onToggle={setNeighborhood} />
      <p className="mt-6 text-lg font-bold text-petrolio">Come preferisci incontrarti?</p>
      <Chips label="Modalità" items={MODES} selected={[mode]} onToggle={setMode} />
      <Why icon={ShieldCheck}>Usiamo solo il nome del quartiere: nessun indirizzo, nessuna posizione.</Why>
    </>,
    <>
      <h1 className="text-3xl font-bold text-petrolio sm:text-4xl">Quando hai un po’ di tempo per te?</h1>
      <p className="mt-2 text-xl text-muted">Più o meno, senza impegno.</p>
      <Chips label="Fasce orarie" items={FASCE} selected={fasce} onToggle={(id) => setFasce((l) => toggle(l, id))} />
    </>,
    <>
      <h1 className="text-3xl font-bold text-petrolio sm:text-4xl">Tutto pronto!</h1>
      <p className="mt-2 text-xl text-muted">Ecco cosa ci hai raccontato. Puoi cambiarlo quando vuoi.</p>
      <dl className="mt-5 divide-y divide-bordo rounded-2xl border border-bordo bg-superficie px-4">
        {[
          ['Ti chiami', name.trim() || '—'],
          ['Ti piace', interests.map(interestLabel).join(', ') || '—'],
          ['Offri', offers.map(skillLabel).join(', ') || '—'],
          ['Vorresti scoprire', seeks.map(skillLabel).join(', ') || '—'],
          ['Dove', `${neighborhood} · ${MODES.find((m) => m.id === mode)?.label}`],
          ['Tempo per te', FASCE.filter((f) => fasce.includes(f.id)).map((f) => f.label).join(', ') || 'Pomeriggio'],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-3">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <label className="mt-5 flex min-h-[56px] cursor-pointer items-center gap-3 text-lg">
        <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="h-6 w-6 accent-primario" />
        Ho almeno 18 anni
      </label>
      <Why icon={ShieldCheck}>Teniamo solo queste poche cose, su questo dispositivo. Nessun dato sanitario.</Why>
      {error && (
        <p role="alert" className="mt-3 font-semibold text-danger">
          {error}
        </p>
      )}
    </>,
  ];
  const last = step === steps.length - 1;

  return (
    <div className="min-h-screen">
      <header className="border-b border-bordo bg-superficie">
        <div className="mx-auto flex max-w-[720px] items-center px-5 py-4">
          <Link to="/" aria-label="SaluteComune, torna alla pagina iniziale">
            <BrandLogo className="h-12 w-auto" />
          </Link>
        </div>
      </header>
      <main id="contenuto" className="mx-auto max-w-[720px] px-5 py-8">
        <div aria-hidden className="mb-6 flex gap-1.5">
          {steps.map((_, i) => (
            <i key={i} className={`h-1.5 flex-1 rounded ${i <= step ? 'bg-primario' : 'bg-bordo'}`} />
          ))}
        </div>
        <p className="sr-only" aria-live="polite">
          Passo {step + 1} di {steps.length}
        </p>
        {steps[step]}
        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          {step === 0 ? (
            <Button variant="ghost" className="w-full sm:w-auto" onClick={() => void tryAnna()}>
              Prova con il profilo di Anna
            </Button>
          ) : (
            <Button variant="ghost" className="w-full sm:w-auto" onClick={() => setStep((s) => s - 1)}>
              Indietro
            </Button>
          )}
          <Button
            className="w-full sm:w-auto"
            disabled={last && !adult}
            onClick={() => (last ? void finish() : setStep((s) => s + 1))}
          >
            {last ? 'Andiamo!' : step === 2 && offers.length === 0 ? 'Avanti, ci penso dopo' : 'Avanti'}
          </Button>
        </div>
      </main>
    </div>
  );
}
