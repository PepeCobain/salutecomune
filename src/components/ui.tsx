import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CircleAlert, Info, Phone } from 'lucide-react';
import { usePageTitle } from './usePageTitle';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const variants: Record<Variant, string> = {
  primary: 'bg-primario text-white hover:bg-primario-scuro',
  secondary: 'border-2 border-primario bg-superficie text-primario hover:bg-success-bg',
  ghost: 'text-primario underline underline-offset-4 hover:bg-success-bg',
  danger: 'border-2 border-danger bg-superficie text-danger hover:bg-danger-bg',
};

const base =
  'inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl px-5 py-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60';

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function LinkButton({
  to,
  variant = 'primary',
  children,
  className = '',
}: {
  to: string;
  variant?: Variant;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link to={to} className={`${base} ${variants[variant]} ${className}`}>
      {children}
    </Link>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-bordo bg-superficie p-5 sm:p-6 ${className}`}>{children}</div>;
}

export function PageTitle({ title, intro }: { title: string; intro?: string }) {
  usePageTitle(title);
  return (
    <header className="mb-6">
      <h1 className="text-3xl font-bold text-petrolio sm:text-4xl">{title}</h1>
      {intro && <p className="mt-2 max-w-3xl text-lg text-muted">{intro}</p>}
    </header>
  );
}

export function DemoBadge({ children = 'DEMO' }: { children?: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md border border-bordo-forte bg-sfondo px-2 py-0.5 text-sm font-semibold text-muted">
      {children}
    </span>
  );
}

export function SafetyNotice() {
  return (
    <aside className="rounded-2xl border border-info bg-info-bg p-5 text-testo" aria-label="Avviso di sicurezza">
      <p className="flex items-start gap-3">
        <Info aria-hidden className="mt-1 shrink-0 text-info" />
        <span>
          SaluteComune offre informazioni generali e non fa diagnosi. Per dubbi sulla tua salute o sui farmaci
          rivolgiti al tuo medico, al farmacista o ai servizi del SSN.
        </span>
      </p>
      <p className="mt-3 flex items-start gap-3 font-semibold">
        <Phone aria-hidden className="mt-1 shrink-0 text-danger" />
        <span>In caso di emergenza chiama il 112.</span>
      </p>
    </aside>
  );
}

export function Alert({ tone, children }: { tone: 'success' | 'warning' | 'danger' | 'info'; children: ReactNode }) {
  const tones = {
    success: 'border-primario bg-success-bg',
    warning: 'border-warning bg-warning-bg',
    danger: 'border-danger bg-danger-bg',
    info: 'border-info bg-info-bg',
  } as const;
  return (
    <div className={`flex items-start gap-3 rounded-xl border-l-4 p-4 ${tones[tone]}`}>
      <CircleAlert aria-hidden className="mt-1 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

/**
 * Nota contestuale breve (progressive disclosure): spiega in una riga il principio della schermata e rimanda
 * all'approfondimento. Niente banner o popup.
 */
export function ContextNote({ children, to, linkLabel }: { children: ReactNode; to?: string; linkLabel?: string }) {
  return (
    <p className="mt-3 flex max-w-3xl items-start gap-2 border-l-4 border-primario pl-3 text-testo">
      <span>
        {children}
        {to && linkLabel && (
          <>
            {' '}
            <Link to={to} className="font-semibold text-primario underline underline-offset-4">
              {linkLabel}
            </Link>
          </>
        )}
      </span>
    </p>
  );
}
