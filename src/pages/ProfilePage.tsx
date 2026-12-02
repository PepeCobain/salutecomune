import { Check } from 'lucide-react';
import { ContextNote, PageTitle } from '../components/ui';
import { INTERESTS, SKILLS } from '../data/demo';
import { useDemo } from '../stores/demo';

const WEEKDAYS = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];

function SkillChips({ kind, legend }: { kind: 'offers' | 'seeks'; legend: string }) {
  const me = useDemo((s) => s.personas.find((p) => p.id === s.currentPersonaId));
  const toggle = useDemo((s) => s.toggleSkill);
  if (!me) return null;
  return (
    <fieldset className="rounded-2xl border border-bordo bg-superficie p-5">
      <legend className="px-1 text-xl font-bold text-petrolio">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-3">
        {SKILLS.map((s) => {
          const on = me[kind].includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={on}
              onClick={() => void toggle(kind, s.id)}
              className={`inline-flex min-h-12 items-center gap-2 rounded-full border-2 px-4 font-semibold ${
                on ? 'border-primario bg-primario text-white' : 'border-bordo-forte bg-superficie text-testo hover:bg-sfondo'
              }`}
            >
              {on && <Check aria-hidden size={18} />}
              {s.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function InterestChips() {
  const me = useDemo((s) => s.personas.find((p) => p.id === s.currentPersonaId));
  const toggle = useDemo((s) => s.toggleInterest);
  if (!me) return null;
  return (
    <fieldset className="rounded-2xl border border-bordo bg-superficie p-5">
      <legend className="px-1 text-xl font-bold text-petrolio">Cosa mi interessa</legend>
      <p className="text-muted">Servono a suggerirti attività in Esplora. Non vengono mostrati ad altre persone.</p>
      <div className="mt-2 flex flex-wrap gap-3">
        {INTERESTS.map((i) => {
          const on = me.interests.includes(i.id);
          return (
            <button
              key={i.id}
              type="button"
              aria-pressed={on}
              onClick={() => void toggle(i.id)}
              className={`inline-flex min-h-12 items-center gap-2 rounded-full border-2 px-4 font-semibold ${
                on ? 'border-primario bg-primario text-white' : 'border-bordo-forte bg-superficie text-testo hover:bg-sfondo'
              }`}
            >
              {on && <Check aria-hidden size={18} />}
              {i.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function ProfilePage() {
  const me = useDemo((s) => s.personas.find((p) => p.id === s.currentPersonaId));
  if (!me) return null;
  return (
    <>
      <PageTitle
        title="I miei interessi"
        intro="Sei tu a scegliere cosa condividere. Tocca le voci per sceglierle: restano solo su questo dispositivo. Partecipare non obbliga a insegnare nulla."
      />
      <div className="-mt-3 mb-6">
        <ContextNote to="/portale/come-funziona#dati" linkLabel="I tuoi dati, le tue scelte">
          Per suggerirti attività usiamo interessi, competenze e quartiere. La disponibilità serve solo a proporre orari in
          cui più persone sono libere. Nessun dato sanitario.
        </ContextNote>
      </div>
      <div className="space-y-6">
        <InterestChips />
        <SkillChips kind="offers" legend="Cosa so fare e posso condividere" />
        <SkillChips kind="seeks" legend="Vorrei imparare" />
        <section className="rounded-2xl border border-bordo bg-superficie p-5" aria-labelledby="disp">
          <h2 id="disp" className="text-xl font-bold text-petrolio">
            Quando sono disponibile
          </h2>
          <ul className="mt-2 space-y-1">
            {me.availability.map((w) => (
              <li key={`${w.weekday}-${w.startHour}`}>
                {WEEKDAYS[w.weekday]}, dalle {w.startHour}:00 alle {w.endHour}:00
              </li>
            ))}
          </ul>
          <p className="mt-2 text-muted">Quartiere: {me.neighborhood}</p>
        </section>
      </div>
    </>
  );
}
