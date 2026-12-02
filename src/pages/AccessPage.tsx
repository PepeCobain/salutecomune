import { ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo, SiteFooter } from '../components/Brand';
import { ContextNote, DemoBadge, LinkButton } from '../components/ui';
import { IDENTITY } from '../data/transparency';
import { authEnabled } from '../services/cloud';
import { usePageTitle } from '../components/usePageTitle';
import { interestLabel, skillLabel } from '../data/demo';
import { useDemo } from '../stores/demo';

export function AccessPage() {
  const allPersonas = useDemo((s) => s.personas);
  // Prima i profili dello scenario dimostrativo (Giovanni, Sara, Paolo), poi gli altri.
  const ORDER = ['giovanni', 'sara', 'paolo'];
  const rank = (id: string) => (ORDER.includes(id) ? ORDER.indexOf(id) : ORDER.length);
  const personas = allPersonas.filter((p) => p.selectable).sort((a, b) => rank(a.id) - rank(b.id));
  const selectPersona = useDemo((s) => s.selectPersona);
  const navigate = useNavigate();
  usePageTitle('Entra nella demo');

  async function choose(id: string) {
    await selectPersona(id);
    navigate('/portale');
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-bordo bg-superficie">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-5 py-4 lg:px-8">
          <Link to="/" aria-label="SaluteComune, torna alla pagina iniziale">
            <BrandLogo className="h-12 w-auto" />
          </Link>
        </div>
      </header>
      <main id="contenuto" className="mx-auto grid max-w-[1200px] gap-8 px-4 py-8 sm:px-5 sm:py-10 lg:grid-cols-[1fr_1.3fr] lg:px-8">
        <section className="min-w-0 rounded-3xl bg-petrolio p-6 text-white sm:p-8">
          <h1 className="text-2xl font-bold break-words sm:text-4xl">Accedi a SaluteComune</h1>
          <p className="mt-4 text-lg">
            Una rete di comunità per proporre attività, partecipare a quelle degli altri e informarsi da fonti ufficiali.
          </p>
          <ul className="mt-6 space-y-3 text-lg">
            <li>• Nessuna registrazione per provare la demo.</li>
            <li>• Profili, luoghi e attività sono sintetici.</li>
            <li>• Nessun dato personale o sanitario richiesto.</li>
          </ul>
          <p className="mt-8 rounded-xl bg-white/10 p-4">
            {authEnabled
              ? 'Account facoltativo: serve solo a salvare la demo nel cloud. Profili e attività restano sintetici.'
              : 'L’accesso con account personale non è attivo in questa versione dimostrativa.'}
          </p>
        </section>

        <section aria-labelledby="scegli-profilo" className="min-w-0 rounded-3xl border border-bordo bg-superficie p-5 sm:p-8">
          <h2 id="scegli-profilo" className="text-2xl font-bold text-petrolio">
            Entra nella demo senza account
          </h2>
          <p className="mt-2 text-muted">Scegli un profilo sintetico per vedere SaluteComune dal suo punto di vista.</p>
          <ContextNote to="/progetto#dati" linkLabel="I tuoi dati, le tue scelte">
            {IDENTITY.today} {IDENTITY.pilot}
          </ContextNote>
          <LinkButton to="/benvenuto" className="mt-5 w-full sm:w-auto">
            Crea il tuo profilo in 2 minuti <ArrowRight aria-hidden size={20} />
          </LinkButton>
          <ul className="mt-6 space-y-4">
            {personas.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => void choose(p.id)}
                  className="group flex w-full items-start justify-between gap-4 rounded-2xl border-2 border-bordo p-5 text-left hover:border-primario hover:bg-success-bg"
                >
                  <span>
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-xl font-bold text-petrolio">
                        {p.name}, {p.age} anni
                      </span>
                      <DemoBadge>Profilo dimostrativo</DemoBadge>
                    </span>
                    <span className="mt-1 block text-testo">{p.description}</span>
                    <span className="mt-2 block text-muted">
                      Interessi: {p.interests.map(interestLabel).join(', ') || '—'} · Sa fare:{' '}
                      {p.offers.map(skillLabel).join(', ') || '—'}
                    </span>
                  </span>
                  <ArrowRight aria-hidden className="mt-1 shrink-0 text-primario" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
