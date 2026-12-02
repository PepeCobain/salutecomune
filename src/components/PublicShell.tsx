import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo, SiteFooter } from './Brand';
import { LinkButton } from './ui';

/** Layout per le pagine pubbliche consultabili senza scegliere un profilo. */
export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <a href="#contenuto" className="skip-link">
        Vai al contenuto
      </a>
      <header className="border-b border-bordo bg-superficie">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <Link to="/" aria-label="SaluteComune, torna alla home">
            <BrandLogo className="h-12 w-auto" />
          </Link>
          <LinkButton to="/accesso">Entra nella demo</LinkButton>
        </div>
      </header>
      <main id="contenuto" className="mx-auto max-w-[900px] px-5 py-10 lg:px-8">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
