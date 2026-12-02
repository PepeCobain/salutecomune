import { Link } from 'react-router-dom';

export function BrandLogo({ className = '', inverse = false }: { className?: string; inverse?: boolean }) {
  return (
    <img
      src={inverse ? '/brand/logo-orizzontale-bianco.png' : '/brand/logo-orizzontale-palette.png'}
      alt="SaluteComune"
      className={className}
      width={1204}
      height={295}
    />
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-bordo bg-superficie">
      <div className="mx-auto max-w-[1200px] px-5 py-6 text-sm text-muted lg:px-8">
        <nav aria-label="Informazioni sul progetto" className="mb-3">
          <ul className="flex flex-wrap gap-x-5 text-base">
            {(
              [
                ['/progetto', 'Il progetto'],
                ['/progetto#dati', 'I tuoi dati'],
                ['/accessibilita', 'Accessibilità'],
              ] as const
            ).map(([to, label]) => (
              <li key={to}>
                <Link to={to} className="inline-flex min-h-12 items-center font-semibold text-primario underline underline-offset-4">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p>
          <strong className="text-testo">Prototipo indipendente</strong> realizzato per il Long Life Hack 2026 · Dati
          sintetici · Nessuna diagnosi · Non sostituisce medico, farmacista o servizi del SSN · Non è un servizio
          pubblico, comunale o del SSN · In emergenza chiama il 112.
        </p>
      </div>
    </footer>
  );
}
