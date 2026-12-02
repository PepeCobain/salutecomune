import { Accessibility, ArrowRight, Ban, Compass, HeartHandshake, Lightbulb, Scale, Search, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo, SiteFooter } from '../components/Brand';
import { LinkButton } from '../components/ui';
import { usePageTitle } from '../components/usePageTitle';
import { PILLARS } from '../data/transparency';

const PILLAR_ICONS = {
  relazioni: Users,
  dati: ShieldCheck,
  regole: Scale,
  ssn: HeartHandshake,
  accessibile: Accessibility,
  'non-commerciale': Ban,
} as const;

const AREAS = [
  {
    n: '01',
    icon: Lightbulb,
    title: 'Proponi',
    text: 'Trasforma una passione in un’attività da fare insieme: SaluteComune trova uno spazio di quartiere e un orario adatto.',
  },
  {
    n: '02',
    icon: Search,
    title: 'Esplora',
    text: 'Scopri le attività proposte da altre persone e partecipa solo se ti va. Suggeriamo attività, mai persone.',
  },
  {
    n: '03',
    icon: Compass,
    title: 'Informazioni sulla salute',
    text: 'Informazioni da fonti istituzionali, in un linguaggio semplice, con il link alla fonte.',
  },
];

export function LandingPage() {
  usePageTitle('Prevenzione e salute di comunità');
  return (
    <div className="min-h-screen">
      <a href="#contenuto" className="skip-link">
        Vai al contenuto
      </a>
      <header className="border-b border-bordo bg-superficie">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <Link to="/" aria-label="SaluteComune, home">
            <BrandLogo className="h-12 w-auto sm:h-14" />
          </Link>
          <nav aria-label="Navigazione pubblica" className="flex flex-wrap items-center gap-2">
            <a href="#come-funziona" className="min-h-12 rounded-xl px-3 py-3 font-semibold text-testo hover:bg-sfondo">
              Come funziona
            </a>
            <Link to="/accessibilita" className="min-h-12 rounded-xl px-3 py-3 font-semibold text-testo hover:bg-sfondo">
              Accessibilità
            </Link>
            <LinkButton to="/accesso">Entra nella demo</LinkButton>
          </nav>
        </div>
      </header>

      <main id="contenuto">
        <section className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 py-12 lg:grid-cols-[1.1fr_1fr] lg:px-8 lg:py-16">
          <div>
            <p className="font-bold uppercase tracking-wide text-primario">Prevenzione · Comunità · Inclusione</p>
            <h1 className="mt-4 text-4xl font-bold leading-tight text-petrolio sm:text-5xl">
              La tecnologia ci connette.{' '}
              <br />
              Le relazioni ci fanno crescere.
            </h1>
            <p className="mt-5 max-w-xl text-xl text-testo">
              Scopri attività, condividi le tue passioni e costruisci relazioni nella vita reale. Le persone propongono,
              altre persone scelgono di partecipare, la tecnologia facilita.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton to="/accesso">
                Scopri SaluteComune <ArrowRight aria-hidden size={20} />
              </LinkButton>
              <a
                href="#come-funziona"
                className="inline-flex min-h-12 items-center rounded-xl border-2 border-primario bg-superficie px-5 font-semibold text-primario hover:bg-success-bg"
              >
                Come funziona
              </a>
            </div>
            <p className="mt-6 text-muted">Senza registrazione. Tutti i profili della demo sono sintetici.</p>
          </div>
          <figure className="rounded-3xl border border-bordo bg-superficie p-8">
            <img
              src="/brand/simbolo-generazioni.png"
              alt="Emblema di SaluteComune: un'anziana e un bambino si sorridono, uniti da un filo a forma di infinito."
              className="mx-auto h-auto w-full max-w-md"
              width={788}
              height={625}
            />
            <figcaption className="mt-4 text-center text-xl font-semibold text-petrolio">
              Rete digitale per la salute di comunità
            </figcaption>
          </figure>
        </section>

        <section aria-labelledby="principi" className="mx-auto max-w-[1200px] px-5 pb-12 lg:px-8">
          <h2 id="principi" className="text-3xl font-bold text-petrolio">
            Cosa ci guida
          </h2>
          <ul className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {PILLARS.map(({ key, title, text }) => {
              const Icon = PILLAR_ICONS[key];
              return (
                <li key={key} className="border-t-2 border-primario pt-4">
                  <h3 className="flex items-center gap-2 text-xl font-bold text-petrolio">
                    <Icon aria-hidden className="shrink-0 text-primario" /> {title}
                  </h3>
                  <p className="mt-2 text-testo">{text}</p>
                </li>
              );
            })}
          </ul>
          <p className="mt-6">
            <Link to="/progetto#dati" className="inline-flex min-h-12 items-center font-semibold text-primario underline underline-offset-4">
              I tuoi dati, le tue scelte: cosa usiamo e dove resta
            </Link>
          </p>
        </section>

        <section id="come-funziona" className="mx-auto max-w-[1200px] scroll-mt-6 px-5 pb-12 lg:px-8">
          <h2 className="text-3xl font-bold text-petrolio">Una comunità, tre modi per partecipare</h2>
          <ul className="mt-6 grid gap-5 md:grid-cols-3">
            {AREAS.map(({ n, icon: Icon, title, text }) => (
              <li key={n} className="rounded-2xl border border-bordo bg-superficie p-6">
                <p className="flex items-center justify-between font-bold text-primario">
                  <span>{n}</span>
                  <Icon aria-hidden />
                </p>
                <h3 className="mt-3 text-xl font-bold text-petrolio">{title}</h3>
                <p className="mt-2 text-testo">{text}</p>
              </li>
            ))}
          </ul>
          <ol className="mt-10 grid gap-4 rounded-2xl bg-petrolio p-6 text-white md:grid-cols-4 md:p-8">
            {[
              'Scegli un profilo dimostrativo, per esempio Giovanni o Sara.',
              'Proponi un’attività che ami o esplora quelle del quartiere.',
              'Partecipi solo dopo una conferma: nessuno viene iscritto in automatico.',
              'La ritrovi in La mia settimana. Se l’orario cambia, decidi tu se riconfermare.',
            ].map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white font-bold text-petrolio">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="principio" className="bg-petrolio text-white">
          <div className="mx-auto max-w-[1200px] px-5 py-12 lg:px-8">
            <h2 id="principio" className="text-3xl font-bold sm:text-4xl">
              Meno tempo online. Più tempo insieme.
            </h2>
            <p className="mt-4 max-w-2xl text-xl">
              La tecnologia non sostituisce le relazioni umane: crea occasioni perché possano nascere.
            </p>
            <p className="mt-6 text-xl font-semibold">Generazioni diverse. Una salute comune.</p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
