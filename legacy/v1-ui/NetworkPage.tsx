import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProposalCard } from '../components/ProposalCard';
import { Button, Card, PageTitle } from '../components/ui';
import { useDemo } from '../stores/demo';

export function NetworkPage() {
  const current = useDemo((s) => s.currentPersonaId);
  const proposals = useDemo((s) => s.proposals);
  const generate = useDemo((s) => s.generate);
  const [status, setStatus] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const autoSearched = useRef(false);

  const pending = proposals.filter((p) => p.status === 'proposta' && current && p.participantIds.includes(current));

  async function onSearch() {
    setBusy(true);
    const n = await generate();
    setBusy(false);
    setStatus(
      n > 0
        ? n === 1
          ? 'Abbiamo trovato 1 persona con cui fare uno scambio.'
          : `Abbiamo trovato ${n} persone con cui fare uno scambio.`
        : 'Per ora non ci sono nuove persone. Puoi aggiungere altre cose che sai fare in “Condividi ciò che sai”.',
    );
  }

  // Un passaggio in meno: alla prima visita la ricerca parte da sola. Nulla viene confermato automaticamente.
  useEffect(() => {
    if (autoSearched.current || pending.length > 0) return;
    autoSearched.current = true;
    void onSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <PageTitle
        title="Incontra persone"
        intro="Persone del quartiere con cui fare uno scambio alla pari: tu insegni qualcosa, l’altra persona insegna qualcosa a te."
      />
      <p role="status" aria-live="polite" className="min-h-7 text-lg font-semibold">
        {busy ? 'Stiamo cercando…' : status}
      </p>

      <section aria-label="Proposte da valutare" className="mt-4">
        {pending.length === 0 ? (
          <Card>
            <p>Nessuna proposta da valutare in questo momento.</p>
          </Card>
        ) : (
          <ul className="space-y-5">
            {pending.map((p) => (
              <li key={p.id}>
                <ProposalCard p={p} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button variant="secondary" onClick={() => void onSearch()} disabled={busy}>
          <Search aria-hidden size={20} /> Cerca di nuovo
        </Button>
        <Link to="/portale/come-funziona" className="inline-flex min-h-12 items-center font-semibold text-primario underline underline-offset-4">
          Come nasce una proposta
        </Link>
      </div>
    </>
  );
}
