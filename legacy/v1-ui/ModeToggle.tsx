import { useDemo } from '../stores/demo';

const OPTIONS = [
  { label: 'Standard', value: false },
  { label: 'Semplice', value: true },
] as const;

/**
 * Selettore della modalità di visualizzazione.
 * "Semplice": testo 22 px, pulsanti più grandi, menu essenziale. Nessuna funzione viene rimossa.
 */
export function ModeToggle() {
  const simple = useDemo((s) => s.largeText);
  const setSimple = useDemo((s) => s.setLargeText);
  return (
    <div
      role="group"
      aria-label="Modalità di visualizzazione"
      className="inline-flex items-center gap-1 rounded-xl border-2 border-bordo-forte bg-superficie p-1"
    >
      <span className="hidden px-2 text-sm font-semibold text-muted sm:inline" aria-hidden>
        Vista
      </span>
      {OPTIONS.map(({ label, value }) => {
        const active = simple === value;
        return (
          <button
            key={label}
            type="button"
            aria-pressed={active}
            onClick={() => void setSimple(value)}
            className={`min-h-11 rounded-lg px-2 font-semibold sm:px-3 ${
              active ? 'bg-petrolio text-white' : 'text-testo hover:bg-sfondo'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
