import { CalendarDays, Check, MapPin, RefreshCw, Sparkles, Ticket as TicketIcon, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { choosePlace } from '../agents/community';
import { findReciprocalMatches } from '../agents/reciprocity';
import { findCommonSlots } from '../agents/scheduling';
import { formatSlot } from '../agents/time';
import { skillLabel } from '../data/demo';
import type { Persona } from '../types/contracts';
import { Button } from './ui';

/**
 * Proposta dell'organizzatore: uno scambio reciproco tra due persone (es. Anna ↔ Luca), con luogo e orario.
 * Usa i moduli esistenti (reciprocity, scheduling, community). Se qualcosa manca o fallisce, mostra
 * una proposta dimostrativa fissa: la demo non resta mai vuota. Solo dati aggregati, nessun dato sanitario.
 */
interface Proposal {
  otherName: string;
  otherAge?: number;
  gives: string[];
  receives: string[];
  place: string;
  placeNote?: string;
  slots: string[];
}

/** Incontro accettato: vale per la sessione del browser, non tocca il motore delle attività. */
const ACCEPTED_KEY = 'sc-incontro-accettato';
interface Accepted {
  title: string;
  slot: string;
  place: string;
  placeNote?: string;
}
function saveAccepted(a: Accepted | null) {
  try {
    if (a) sessionStorage.setItem(ACCEPTED_KEY, JSON.stringify(a));
    else sessionStorage.removeItem(ACCEPTED_KEY);
  } catch {
    /* sessionStorage non disponibile: la conferma resta solo a schermo */
  }
}
function loadAccepted(): Accepted | null {
  try {
    const raw = sessionStorage.getItem(ACCEPTED_KEY);
    return raw ? (JSON.parse(raw) as Accepted) : null;
  } catch {
    return null;
  }
}

/** Tagliando dell'incontro confermato, mostrato in cima a La mia settimana. */
export function AcceptedTicket() {
  const [a, setA] = useState(loadAccepted);
  if (!a) return null;
  return (
    <article className="mb-6 rounded-2xl border-2 border-primario bg-success-bg p-5 sm:p-6">
      <p className="inline-flex items-center gap-2 rounded-full border-2 border-primario bg-superficie px-3 py-1 text-sm font-bold text-primario">
        <Check aria-hidden size={18} /> Incontro confermato
      </p>
      <h2 className="mt-3 text-xl font-bold text-petrolio">{a.title}</h2>
      <div className="mt-3 border-t-2 border-dashed border-primario pt-3 text-lg">
        <p className="flex items-start gap-2 font-semibold">
          <CalendarDays aria-hidden className="mt-1 shrink-0 text-primario" size={20} /> {a.slot}
        </p>
        <p className="mt-1 flex items-start gap-2">
          <MapPin aria-hidden className="mt-1 shrink-0 text-civico" size={20} />
          <span>
            <span className="font-semibold text-civico">{a.place}</span>
            {a.placeNote && <span className="block text-muted">{a.placeNote}</span>}
          </span>
        </p>
      </div>
      <Button
        variant="ghost"
        className="mt-3 w-full sm:w-auto"
        onClick={() => {
          saveAccepted(null);
          setA(null);
        }}
      >
        Annulla l’incontro
      </Button>
    </article>
  );
}

const FALLBACK: Proposal[] = [
  {
    otherName: 'Luca',
    otherAge: 24,
    gives: ['Cucina di casa'],
    receives: ['Uso dello smartphone', 'Videochiamate con la famiglia'],
    place: 'Centro civico Via dei Tigli (DEMO)',
    placeNote: 'Ascensore, bagno accessibile, cucina comune',
    slots: ['martedì, dalle 10:00 alle 11:30', 'giovedì, dalle 16:00 alle 17:30'],
  },
];

function buildProposals(me: Persona | undefined, personas: Persona[]): Proposal[] {
  if (!me) return FALLBACK;
  try {
    const list = findReciprocalMatches(me, personas.filter((p) => p.selectable !== false))
      .slice(0, 3)
      .map((m) => {
        const place = choosePlace(me, m.other);
        const slots = findCommonSlots(me, m.other, [], new Date(), 3).map(formatSlot);
        return {
          otherName: m.other.name,
          otherAge: m.other.age,
          gives: m.gives.map(skillLabel),
          receives: m.receives.map(skillLabel),
          place: place.name,
          placeNote: place.accessibility,
          slots,
        };
      })
      .filter((p) => p.slots.length > 0);
    return list.length > 0 ? list : FALLBACK;
  } catch {
    return FALLBACK;
  }
}

export function ExchangeProposal({ me, personas }: { me: Persona | undefined; personas: Persona[] }) {
  const proposals = useMemo(() => buildProposals(me, personas), [me, personas]);
  const [index, setIndex] = useState(0);
  const [slotIndex, setSlotIndex] = useState(0);
  const [accepted, setAccepted] = useState(false);

  const p = proposals[index];
  if (!p) {
    return (
      <section aria-labelledby="proposta" className="mb-8 rounded-2xl border-2 border-bordo bg-superficie p-5">
        <h2 id="proposta" className="text-xl font-bold text-petrolio">
          Nessun’altra proposta per oggi
        </h2>
        <Button variant="secondary" className="mt-3 w-full sm:w-auto" onClick={() => setIndex(0)}>
          Rivedi le proposte
        </Button>
      </section>
    );
  }
  const slot = p.slots[slotIndex % p.slots.length];
  const meName = me?.name ?? 'Anna';

  if (accepted) {
    return (
      <section aria-labelledby="proposta" aria-live="polite" className="mb-8">
        <article className="rounded-2xl border-2 border-primario bg-success-bg p-5 sm:p-6">
          <p className="inline-flex items-center gap-2 rounded-full border-2 border-primario bg-superficie px-3 py-1 text-sm font-bold text-primario">
            <Check aria-hidden size={18} /> Incontro confermato
          </p>
          <h2 id="proposta" className="mt-3 text-2xl font-bold text-petrolio">
            {meName} ↔ {p.otherName}
          </h2>
          <div className="mt-3 border-t-2 border-dashed border-primario pt-3 text-lg">
            <p className="flex items-start gap-2 font-semibold">
              <CalendarDays aria-hidden className="mt-1 shrink-0 text-primario" size={20} /> {slot}
            </p>
            <p className="mt-1 flex items-start gap-2">
              <MapPin aria-hidden className="mt-1 shrink-0 text-civico" size={20} />
              <span>
                <span className="font-semibold text-civico">{p.place}</span>
                {p.placeNote && <span className="block text-muted">{p.placeNote}</span>}
              </span>
            </p>
          </div>
          <p className="mt-3 flex items-center gap-2 text-muted">
            <TicketIcon aria-hidden size={18} /> {p.otherName} riceve la conferma. Puoi annullare quando vuoi.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/portale/settimana"
              className="inline-flex min-h-[56px] w-full items-center justify-center rounded-xl bg-primario px-5 font-semibold text-white hover:bg-primario-scuro sm:w-auto"
            >
              Vai a La mia settimana
            </Link>
            <Button variant="ghost" className="w-full sm:w-auto" onClick={() => {
                saveAccepted(null);
                setAccepted(false);
              }}
            >
              Annulla
            </Button>
          </div>
        </article>
      </section>
    );
  }

  return (
    <section aria-labelledby="proposta" className="mb-8">
      <article className="rounded-2xl border-2 border-terracotta bg-superficie p-5 sm:p-6">
        <p className="inline-flex items-center gap-2 text-sm font-bold tracking-wide text-terracotta uppercase">
          <Sparkles aria-hidden size={18} /> Proposta dell’organizzatore
        </p>
        <h2 id="proposta" className="mt-2 text-2xl font-bold text-petrolio" aria-live="polite">
          {meName} ↔ {p.otherName}
        </h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          <li className="rounded-xl bg-ambra-bg p-3">
            <span className="block text-sm font-bold text-ambra uppercase">Tu offri</span>
            <span className="text-lg font-semibold">{p.gives.join(', ')}</span>
          </li>
          <li className="rounded-xl bg-success-bg p-3">
            <span className="block text-sm font-bold text-primario uppercase">Scopri</span>
            <span className="text-lg font-semibold">{p.receives.join(', ')}</span>
          </li>
        </ul>
        <p className="mt-3 flex items-start gap-2 text-lg font-semibold">
          <CalendarDays aria-hidden className="mt-1 shrink-0 text-primario" size={20} /> {slot}
        </p>
        <p className="mt-1 flex items-start gap-2 text-lg">
          <MapPin aria-hidden className="mt-1 shrink-0 text-civico" size={20} />
          <span>
            <span className="font-semibold text-civico">{p.place}</span>
            {p.placeNote && <span className="block text-base text-muted">{p.placeNote}</span>}
          </span>
        </p>
        <p className="mt-2 text-muted">Perché: vi siete scelti a vicenda negli interessi e siete liberi nello stesso orario.</p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button
            className="w-full sm:w-auto"
            onClick={() => {
              saveAccepted({ title: `${meName} ↔ ${p.otherName}: ${p.gives[0]} e ${p.receives[0]}`, slot: slot ?? '', place: p.place, placeNote: p.placeNote });
              setAccepted(true);
            }}
          >
            <Check aria-hidden size={20} /> Accetta
          </Button>
          <Button
            variant="secondary"
            className="w-full sm:w-auto"
            disabled={p.slots.length < 2}
            onClick={() => setSlotIndex((i) => i + 1)}
          >
            <RefreshCw aria-hidden size={20} /> Proponi altro giorno
          </Button>
          <Button
            variant="ghost"
            className="w-full sm:w-auto"
            onClick={() => {
              setIndex((i) => i + 1);
              setSlotIndex(0);
            }}
          >
            <X aria-hidden size={20} /> Salta
          </Button>
        </div>
      </article>
    </section>
  );
}
