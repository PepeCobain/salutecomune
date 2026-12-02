import { Accessibility, CalendarDays, Compass, Eye, House, Lightbulb, LogOut, MapPin, Search, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDemo } from '../stores/demo';
import { BrandLogo, SiteFooter } from './Brand';
import { CloudAccount } from './CloudAccount';

const NAV = [
  { to: '/portale', label: 'Inizio', icon: House, end: true },
  { to: '/portale/esplora', label: 'Esplora', icon: Search },
  { to: '/portale/proponi', label: 'Proponi', icon: Lightbulb },
  { to: '/portale/settimana', label: 'La mia settimana', short: 'Settimana', icon: CalendarDays },
  { to: '/portale/servizi', label: 'Informazioni sulla salute', short: 'Salute', icon: Compass },
];

const SECONDARY = [
  { to: '/portale/interessi', label: 'I miei interessi', icon: Sparkles },
  { to: '/portale/luoghi', label: 'Luoghi di fiducia', icon: MapPin },
  { to: '/portale/come-funziona', label: 'Come funziona', icon: Eye },
  { to: '/portale/accessibilita', label: 'Accessibilità', icon: Accessibility },
];

function navClass({ isActive }: { isActive: boolean }) {
  return `flex min-h-12 items-center gap-3 rounded-xl px-4 py-2 font-semibold ${
    isActive ? 'bg-primario text-white' : 'text-testo hover:bg-success-bg'
  }`;
}

function SecondaryLinks() {
  return (
    <>
      {SECONDARY.map(({ to, label, icon: Icon }) => (
        <li key={to}>
          <NavLink to={to} className={navClass}>
            <Icon aria-hidden size={22} />
            {label}
          </NavLink>
        </li>
      ))}
    </>
  );
}

export function AppShell() {
  const personas = useDemo((s) => s.personas);
  const current = useDemo((s) => s.currentPersonaId);
  const selectPersona = useDemo((s) => s.selectPersona);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const prevPath = useRef(pathname);
  const me = personas.find((p) => p.id === current);

  // Dopo ogni cambio di pagina si torna in cima e il focus va al contenuto,
  // così chi usa tastiera o screen reader riparte da lì.
  useEffect(() => {
    if (prevPath.current === pathname) return;
    prevPath.current = pathname;
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  async function exit() {
    await selectPersona(null);
    navigate('/');
  }

  return (
    <div className="min-h-screen pb-24 lg:pb-0">
      <a href="#contenuto" className="skip-link">
        Vai al contenuto
      </a>
      <div className="bg-petrolio px-4 py-2 text-center text-sm font-semibold text-white" role="note">
        Prototipo dimostrativo: persone, luoghi e attività sono inventati.
      </div>
      <header className="border-b border-bordo bg-superficie">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-5 py-3 lg:px-8">
          <Link to="/portale" aria-label="SaluteComune, pagina iniziale del portale">
            <BrandLogo className="h-11 w-auto sm:h-12" />
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <CloudAccount />
            {me && (
              <>
                <p className="text-right leading-tight">
                  <span className="block font-semibold">
                    {me.name}, {me.age} anni
                  </span>
                  <span className="text-sm text-muted">Profilo dimostrativo</span>
                </p>
                <button
                  type="button"
                  onClick={() => void exit()}
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-bordo-forte px-3 font-semibold hover:bg-sfondo"
                >
                  <LogOut aria-hidden size={20} />
                  <span>Esci</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1200px] gap-8 px-4 py-6 sm:px-5 lg:px-8">
        <nav aria-label="Navigazione principale" className="hidden w-[280px] shrink-0 lg:block">
          <ul className="sticky top-6 space-y-1">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink to={to} end={end} className={navClass}>
                  <Icon aria-hidden size={22} />
                  {label}
                </NavLink>
              </li>
            ))}
            <li className="pt-4">
              <hr className="border-bordo" />
            </li>
            <SecondaryLinks />
          </ul>
        </nav>

        <main id="contenuto" ref={mainRef} className="min-w-0 flex-1" tabIndex={-1}>
          <Outlet />
          <nav aria-label="Altre sezioni" className="mt-10 lg:hidden">
            <ul className="flex flex-wrap gap-3">
              <SecondaryLinks />
            </ul>
          </nav>
        </main>
      </div>

      <SiteFooter />

      <nav
        aria-label="Navigazione rapida"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-bordo bg-superficie lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {NAV.map(({ to, label, short, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex min-h-16 flex-col items-center justify-center gap-0.5 px-0.5 py-2 text-center text-[12px] leading-tight font-semibold [overflow-wrap:anywhere] ${
                    isActive ? 'text-primario' : 'text-muted'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon aria-hidden size={24} strokeWidth={isActive ? 2.6 : 2} />
                    <span>{short ?? label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
