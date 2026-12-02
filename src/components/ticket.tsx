import { CircleCheck, CircleX, Lightbulb, RefreshCw, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { WeekEntry } from '../agents/activities';
import { findPlace } from '../agents/community';
import type { CommunityActivity } from '../types/contracts';
import { freeSeatsText, organizerName } from './activity';

const TZ = 'Europe/Rome';
const weekdayFmt = new Intl.DateTimeFormat('it-IT', { weekday: 'short', timeZone: TZ });
const dayFmt = new Intl.DateTimeFormat('it-IT', { day: 'numeric', timeZone: TZ });
const monthFmt = new Intl.DateTimeFormat('it-IT', { month: 'short', timeZone: TZ });
const fullDateFmt = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ });
const timeFmt = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: TZ });

/** Stati della settimana: gli stessi ruoli del motore (myActivities), sempre con icona e testo. */
export const TICKET_STATE: Record<WeekEntry['role'], { label: string; icon: LucideIcon; className: string }> = {
  organizzo: { label: 'Organizzi', icon: Lightbulb, className: 'border-petrolio text-petrolio' },
  partecipo: { label: 'Partecipi', icon: CircleCheck, className: 'border-primario text-primario' },
  'da-riconfermare': { label: 'Da riconfermare', icon: RefreshCw, className: 'border-warning bg-warning-bg text-warning' },
  annullata: { label: 'Annullata da chi organizza', icon: CircleX, className: 'border-danger bg-danger-bg text-danger' },
};

export function TicketState({ role }: { role: WeekEntry['role'] }) {
  const { label, icon: Icon, className } = TICKET_STATE[role];
  return (
    <p className={`inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border-2 px-3 py-1 text-sm font-bold ${className}`}>
      <Icon aria-hidden size={18} className="shrink-0" />
      <span>
        <span className="sr-only">Stato: </span>
        {label}
      </span>
    </p>
  );
}

/** Blocco data: giorno della settimana, giorno e mese, con la data completa per gli screen reader. */
export function TicketDate({ start }: { start: string }) {
  const d = new Date(start);
  return (
    <time
      dateTime={start}
      className="flex w-20 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-petrolio bg-sfondo px-2 py-2 text-center text-petrolio"
    >
      <span aria-hidden className="text-sm font-bold uppercase tracking-wide">
        {weekdayFmt.format(d).replace('.', '')}
      </span>
      <span aria-hidden className="text-3xl leading-none font-bold">
        {dayFmt.format(d)}
      </span>
      <span aria-hidden className="text-sm font-bold uppercase tracking-wide">
        {monthFmt.format(d).replace('.', '')}
      </span>
      <span className="sr-only">{fullDateFmt.format(d)}</span>
    </time>
  );
}

export function ticketTimePlace(activity: CommunityActivity): string {
  const place = findPlace(activity.placeId);
  const time = `Dalle ${timeFmt.format(new Date(activity.slot.start))} alle ${timeFmt.format(new Date(activity.slot.end))}`;
  return place ? `${time} · ${place.name}` : time;
}

/** Biglietto di La mia settimana: data, titolo, orario e luogo, stato esplicito. Le azioni vanno nei children. */
export function Ticket({ entry, children }: { entry: WeekEntry; children?: ReactNode }) {
  const a = entry.activity;
  const place = findPlace(a.placeId);
  const cancelled = entry.role === 'annullata';
  return (
    <article
      className={`rounded-2xl border-2 bg-superficie p-4 sm:p-6 ${
        entry.role === 'da-riconfermare' ? 'border-warning' : cancelled ? 'border-dashed border-bordo-forte' : 'border-bordo'
      }`}
    >
      <div className="flex items-start gap-4">
        <TicketDate start={a.slot.start} />
        <div className="min-w-0 flex-1 break-words">
          <TicketState role={entry.role} />
          <h2 className={`mt-2 text-xl font-bold text-petrolio ${cancelled ? 'line-through decoration-2' : ''}`}>{a.title}</h2>
          <p className="mt-1 text-lg font-semibold">{ticketTimePlace(a)}</p>
        </div>
      </div>
      <div className="mt-3 border-t-2 border-dashed border-bordo pt-3 text-testo">
        {place && <p className="text-muted">{place.accessibility}</p>}
        <p className="mt-1">
          {freeSeatsText(a)} · proposta da {organizerName(a)} (profilo dimostrativo)
        </p>
      </div>
      {children}
    </article>
  );
}
