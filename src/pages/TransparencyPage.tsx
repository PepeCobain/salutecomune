import { DataChoices } from '../components/DataChoices';
import { PageTitle } from '../components/ui';
import { ENGINE } from '../data/transparency';
import { formatTimestamp } from '../agents/time';
import { useDemo } from '../stores/demo';

const STEPS = [
  'Una persona propone un’attività con parole sue. Riconosciamo gli interessi con regole semplici e lei può correggerli. Se l’AI cloud è attiva, suggerisce altri interessi, che lei aggiunge solo se vuole.',
  'Cerchiamo uno spazio comunitario adatto e senza barriere d’accesso, con posti sufficienti. Tra gli orari in cui lo spazio è aperto e chi propone è libero, suggeriamo quello in cui sono libere più persone con interessi compatibili.',
  'Prima delle adesioni chi propone vede solo dei numeri, mai nomi, e pubblica solo quando conferma. Dopo, vede chi ha scelto di partecipare.',
  'In Esplora ognuno vede le attività in linea con i propri interessi e competenze, prima quelle del suo quartiere, con il perché. Età, genere, aspetto, religione o salute non contano.',
  'Partecipare, cambiare orario o rinunciare richiede sempre una conferma. Se l’orario cambia, chi partecipa deve riconfermare.',
];

const MODULES = [
  ['Orchestrator', 'Coordina proposta, adesione, cambi di orario e segnalazioni; registra ogni passaggio.'],
  ['Reciprocity', 'Mostra cosa potresti imparare o in cosa puoi dare una mano. È un invito, mai un obbligo.'],
  ['Community', 'Riconosce gli interessi a regole, suggerisce attività per interessi in comune e sceglie lo spazio: solo spazi comunitari senza barriere e con posti sufficienti, poi il più adatto, a parità quello del quartiere. Se attiva, l’AI cloud suggerisce solo interessi da confermare.'],
  ['Scheduling', 'Trova orari in cui lo spazio è aperto e chi propone è libero; nei cambi di orario considera anche chi partecipa. Esclude festività e sovrapposizioni.'],
  ['Knowledge', 'Mostra solo guide approvate con fonte istituzionale, oppure si astiene.'],
  ['Guardian', 'Blocca nelle proposte richieste di soldi, temi di salute personale, dati personali, luoghi privati, appuntamenti romantici e minori. Controlla posti, maggiore età e sovrapposizioni. Nessuna adesione automatica.'],
] as const;

export function TransparencyPage() {
  const events = useDemo((s) => s.events);
  const recent = [...events].reverse().slice(0, 40);
  return (
    <>
      <PageTitle title="Come funziona" intro="Come nasce un’attività e cosa fa SaluteComune con le tue scelte." />

      <ol className="space-y-3">
        {STEPS.map((step, i) => (
          <li key={step} className="flex gap-3 rounded-2xl border border-bordo bg-superficie p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primario font-bold text-white">
              {i + 1}
            </span>
            <span className="pt-1">{step}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 font-semibold">{ENGINE.explanation}</p>
      <p className="mt-1 text-muted">{ENGINE.nextStep}</p>

      <div className="mt-8">
        <DataChoices />
      </div>

      <details className="mt-8 rounded-2xl border border-bordo bg-superficie p-5">
        <summary className="min-h-12 cursor-pointer text-xl font-bold text-petrolio">
          Dettagli tecnici: i sei moduli e il registro delle operazioni
        </summary>
        <dl className="mt-4 grid gap-3 md:grid-cols-2">
          {MODULES.map(([name, text]) => (
            <div key={name} className="rounded-xl border border-bordo p-4">
              <dt className="font-bold text-petrolio">{name}</dt>
              <dd className="mt-1">{text}</dd>
            </div>
          ))}
        </dl>

        <h2 className="mt-6 text-xl font-bold text-petrolio">Registro delle operazioni</h2>
        <p className="mt-1 text-muted">
          Ultime {recent.length} operazioni. Si registrano solo modulo, azione, esito e modalità (“regole” o “ai-cloud”):
          mai i testi di proposte, domande o risposte dell’AI.
        </p>
        {recent.length === 0 ? (
          <p className="mt-3">Nessuna operazione ancora.</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-xl border border-bordo" tabIndex={0} aria-label="Registro, scorribile">
            <table className="w-full text-left">
              <caption className="sr-only">Registro tecnico delle operazioni dei moduli</caption>
              <thead className="bg-sfondo">
                <tr>
                  <th scope="col" className="px-4 py-3">Ora</th>
                  <th scope="col" className="px-4 py-3">Modulo</th>
                  <th scope="col" className="px-4 py-3">Azione</th>
                  <th scope="col" className="px-4 py-3">Esito</th>
                  <th scope="col" className="px-4 py-3">Modalità</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((e) => (
                  <tr key={e.id} className="border-t border-bordo">
                    <td className="whitespace-nowrap px-4 py-2 text-muted">{formatTimestamp(e.timestamp)}</td>
                    <td className="px-4 py-2 font-semibold">{e.module}</td>
                    <td className="px-4 py-2">{e.action}</td>
                    <td className="px-4 py-2 font-mono text-sm">{e.resultCode}</td>
                    <td className="px-4 py-2 text-sm">{e.mode}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </>
  );
}
