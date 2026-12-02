import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, PageTitle } from '../components/ui';
import { applyTextSize, currentTextSize, saveTextSize } from '../services/textSize';
import { useDemo } from '../stores/demo';

export function AccessibilityPage() {
  const resetDemo = useDemo((s) => s.resetDemo);
  const navigate = useNavigate();
  const [askReset, setAskReset] = useState(false);
  const [large, setLarge] = useState(() => currentTextSize() === 'grande');

  function changeTextSize(on: boolean) {
    setLarge(on);
    void saveTextSize(on ? 'grande' : 'normale');
  }

  return (
    <>
      <PageTitle
        title="Accessibilità"
        intro="Una sola interfaccia, uguale per tutte le età: non c’è una versione speciale per le persone anziane. Qui puoi adattarla a come ti trovi meglio."
      />
      <div className="space-y-6">
        <section aria-labelledby="dimensione-testo" className="rounded-2xl border border-bordo bg-superficie p-5">
          <h2 id="dimensione-testo" className="text-xl font-bold text-petrolio">
            Dimensione del testo
          </h2>
          <p className="mt-1">Il testo di base è a 18{' '}px. Se preferisci, puoi ingrandirlo in tutte le pagine.</p>
          <label className="mt-3 flex min-h-[56px] cursor-pointer items-center gap-3 rounded-xl border-2 border-bordo-forte px-4 font-semibold">
            <input
              type="checkbox"
              checked={large}
              onChange={(e) => changeTextSize(e.target.checked)}
              aria-describedby="dimensione-testo-nota"
              className="h-6 w-6 shrink-0 accent-[var(--color-primario)]"
            />
            Testo più grande
          </label>
          <p id="dimensione-testo-nota" className="mt-2 text-muted">
            La scelta resta salvata su questo dispositivo.
          </p>
          <p className="mt-3">
            Puoi usare anche lo zoom del browser: Ctrl e + per ingrandire, Ctrl e 0 per tornare alla dimensione normale
            (su Mac, Cmd al posto di Ctrl). I contenuti restano leggibili e completi anche al 200%: verificato in
            simulazione.
          </p>
        </section>

        <section className="rounded-2xl border border-bordo bg-superficie p-5">
          <h2 className="text-xl font-bold text-petrolio">Cosa trovi in SaluteComune</h2>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>Navigazione completa da tastiera, con focus sempre visibile.</li>
            <li>Pulsanti grandi, etichette esplicite e icone sempre accompagnate da testo.</li>
            <li>Animazioni ridotte se il dispositivo lo richiede.</li>
            <li>Obiettivo WCAG 2.2 AA, da verificare: non è una certificazione.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-bordo bg-superficie p-5">
          <h2 className="text-xl font-bold text-petrolio">Ricomincia la demo</h2>
          <p className="mt-1">
            Cancella attività proposte, adesioni e segnalazioni salvate su questo dispositivo. Le attività di esempio del
            quartiere tornano come all’inizio e il testo torna alla dimensione normale.
          </p>
          {!askReset ? (
            <Button variant="danger" className="mt-3" onClick={() => setAskReset(true)}>
              <RotateCcw aria-hidden size={20} /> Ricomincia da capo
            </Button>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-3" role="group" aria-label="Conferma reset">
              <span className="font-semibold">Vuoi davvero cancellare i dati della demo?</span>
              <Button
                variant="danger"
                onClick={() => {
                  void resetDemo().then(() => {
                    // resetDemo svuota tutte le preferenze salvate, compresa la dimensione del testo.
                    applyTextSize('normale');
                    setLarge(false);
                    navigate('/');
                  });
                }}
              >
                Sì, cancella
              </Button>
              <Button variant="secondary" onClick={() => setAskReset(false)}>
                Annulla
              </Button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
