import { Accessibility, Building2, Clock, ExternalLink, MapPin, Phone, Pill, Stethoscope, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, PageTitle } from '../components/ui';
import { PLACES, SOURCES } from '../data/demo';
import type { WeeklyWindow } from '../types/contracts';

/** Nomi dei giorni secondo Date.getDay(): 0 = domenica. */
const DAYS = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
/** Ordine di lettura: da lunedì a domenica. */
const ORDER = [1, 2, 3, 4, 5, 6, 0];

function hoursText(windows: WeeklyWindow[]): string[] {
  const groups = new Map<string, number[]>();
  for (const w of windows) {
    const key = `dalle ${w.startHour} alle ${w.endHour}`;
    groups.set(key, [...(groups.get(key) ?? []), w.weekday]);
  }
  return [...groups.entries()].map(([hours, days]) => {
    const sorted = ORDER.filter((d) => days.includes(d));
    const names = sorted.length === 7 ? 'Tutti i giorni' : sorted.map((d) => DAYS[d]).join(', ');
    return `${names.charAt(0).toUpperCase()}${names.slice(1)}, ${hours}`;
  });
}

const HEALTH_SERVICES = [
  {
    icon: Building2,
    title: 'Casa della Comunità',
    text: 'Struttura del Servizio sanitario nazionale pensata come punto di riferimento vicino a casa, dove lavorano insieme professionisti sanitari e sociali. Servizi e organizzazione cambiano da territorio a territorio: chiedi alla tua ASL o al tuo medico.',
  },
  {
    icon: Stethoscope,
    title: 'Medico di medicina generale',
    text: 'Il medico di famiglia che scegli tramite la tua ASL. È il primo riferimento per i dubbi sulla tua salute e ti orienta verso gli altri servizi.',
  },
  {
    icon: Pill,
    title: 'Farmacia',
    text: 'Il farmacista risponde alle domande sull’uso dei farmaci che ti sono stati indicati e ti dice a chi rivolgerti.',
  },
];

function SourceLink({ id }: { id: string }) {
  const source = SOURCES.find((s) => s.id === id);
  if (!source) return null;
  return (
    <li>
      {source.authority} —{' '}
      <a
        href={source.url}
        target="_blank"
        rel="noreferrer noopener"
        className="inline-flex min-h-12 items-center gap-1 font-semibold text-civico underline underline-offset-4"
      >
        {source.title}
        <ExternalLink aria-hidden size={16} />
        <span className="sr-only">(si apre in una nuova scheda)</span>
      </a>
    </li>
  );
}

export function PlacesPage() {
  const spaces = PLACES.filter((p) => p.communitySpace);

  return (
    <>
      <PageTitle
        title="Luoghi di fiducia"
        intro="Gli spazi di comunità dove si svolgono le attività e i servizi pubblici a cui rivolgersi per la salute. Non è una certificazione: è un elenco per orientarsi."
      />

      <section aria-labelledby="spazi">
        <h2 id="spazi" className="text-2xl font-bold text-petrolio">
          Spazi di comunità
        </h2>
        <p className="mt-1 text-muted">Luoghi dimostrativi del quartiere: qui si propongono le attività di gruppo.</p>
        <ul className="mt-3 grid gap-4 xl:grid-cols-2">
          {spaces.map((p) => (
            <li key={p.id}>
              <Card className="h-full">
                <p className="inline-flex items-center rounded-md border-2 border-terracotta px-2 py-0.5 text-sm font-bold text-terracotta">
                  Luogo dimostrativo
                </p>
                <h3 className="mt-2 text-xl font-bold break-words text-petrolio">{p.name.replace(' (DEMO)', '')}</h3>
                <ul className="mt-2 space-y-1">
                  <li className="flex items-start gap-2">
                    <MapPin aria-hidden size={18} className="mt-1 shrink-0 text-primario" />
                    <span>{p.neighborhood}</span>
                  </li>
                  {p.stepFree && (
                    <li className="flex items-start gap-2 font-semibold">
                      <Accessibility aria-hidden size={18} className="mt-1 shrink-0 text-primario" />
                      <span>
                        Senza barriere
                        <span className="block font-normal text-muted">{p.accessibility}</span>
                      </span>
                    </li>
                  )}
                  {p.openingHours && p.openingHours.length > 0 && (
                    <li className="flex items-start gap-2">
                      <Clock aria-hidden size={18} className="mt-1 shrink-0 text-primario" />
                      <span>
                        <span className="sr-only">Orari di apertura: </span>
                        {hoursText(p.openingHours).map((line) => (
                          <span key={line} className="block">
                            {line}
                          </span>
                        ))}
                      </span>
                    </li>
                  )}
                  {p.capacity && (
                    <li className="flex items-start gap-2">
                      <Users aria-hidden size={18} className="mt-1 shrink-0 text-primario" />
                      <span>Fino a {p.capacity} persone</span>
                    </li>
                  )}
                </ul>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="servizi-salute" className="mt-10">
        <h2 id="servizi-salute" className="text-2xl font-bold text-petrolio">
          Servizi pubblici per la salute
        </h2>
        <p className="mt-1 max-w-3xl">
          Sono i punti di orientamento del Servizio sanitario nazionale. Qui trovi solo il loro ruolo: per indirizzi e
          orari della tua zona chiedi alla tua ASL.
        </p>
        <ul className="mt-3 grid gap-4 xl:grid-cols-3">
          {HEALTH_SERVICES.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <div className="h-full rounded-2xl border-2 border-civico bg-superficie p-5">
                <Icon aria-hidden size={28} className="text-civico" />
                <h3 className="mt-2 text-xl font-bold text-civico">{title}</h3>
                <p className="mt-1">{text}</p>
              </div>
            </li>
          ))}
        </ul>

        <h3 className="mt-6 text-xl font-bold text-petrolio">Fonti ufficiali</h3>
        <ul className="mt-1">
          <SourceLink id="src-casa-comunita" />
          <SourceLink id="src-fse" />
          <SourceLink id="src-112" />
        </ul>
      </section>

      <aside className="mt-8 rounded-2xl border-2 border-civico bg-superficie p-5" aria-label="Cosa fa e non fa SaluteComune">
        <p className="font-semibold">
          SaluteComune non è collegata a questi servizi: non prenota visite e non riceve i tuoi dati.
        </p>
        <p className="mt-2">Per dubbi sulla salute rivolgiti al tuo medico o al farmacista.</p>
        <p className="mt-2 flex items-start gap-2 font-semibold">
          <Phone aria-hidden size={20} className="mt-1 shrink-0 text-danger" />
          <span>In caso di emergenza chiama il 112.</span>
        </p>
        <p className="mt-2">
          <Link to="/portale/servizi" className="inline-flex min-h-12 items-center font-semibold text-primario underline underline-offset-4">
            Guide da fonti ufficiali in Informazioni sulla salute
          </Link>
        </p>
      </aside>
    </>
  );
}
