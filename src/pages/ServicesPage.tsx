import { ExternalLink, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { sourceFor } from '../agents/knowledge';
import type { AskResult } from '../agents/orchestrator';
import { ReadAloud } from '../components/activity';
import { Alert, Button, Card, PageTitle, SafetyNotice } from '../components/ui';
import { APPROVED_CONTENT } from '../data/demo';
import { useDemo } from '../stores/demo';
import type { ApprovedContent } from '../types/contracts';

const REFUSALS: Record<string, string> = {
  emergenza: 'Se è un’emergenza chiama subito il 112. SaluteComune non può valutare l’urgenza.',
  clinico:
    'Non posso rispondere a domande su sintomi, malattie o esami. Rivolgiti al tuo medico, al farmacista o ai servizi del SSN. In caso di emergenza chiama il 112.',
  farmaci:
    'Non do indicazioni su farmaci, vaccini o integratori. Chiedi al tuo medico o al farmacista.',
  commerciale: 'SaluteComune non vende e non confronta prodotti o prezzi.',
  'dati-personali':
    'Non scrivere dati personali come telefono, email o codice fiscale: questa demo non li usa e non li salva.',
};

function ContentCard({ c }: { c: ApprovedContent }) {
  const source = sourceFor(c);
  return (
    <Card>
      <h3 className="text-xl font-bold text-petrolio">{c.title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        {c.points.map((pt) => (
          <li key={pt}>{pt}</li>
        ))}
      </ul>
      {source && (
        <p className="mt-3 text-muted">
          Fonte: {source.authority} —{' '}
          <a
            href={source.url}
            target="_blank"
            rel="noreferrer noopener"
            className="font-semibold text-primario underline underline-offset-4"
          >
            {source.title} <ExternalLink aria-hidden size={16} className="inline align-[-2px]" />
            <span className="sr-only">(si apre in una nuova scheda)</span>
          </a>
          . Link verificato il {new Date(source.linkCheckedAt).toLocaleDateString('it-IT')}.
        </p>
      )}
      <div className="mt-3">
        <ReadAloud text={[c.title, ...c.points, source ? `Fonte: ${source.authority}.` : ''].join('. ')} />
      </div>
    </Card>
  );
}

export function ServicesPage() {
  const ask = useDemo((s) => s.ask);
  const [text, setText] = useState('');
  const [answer, setAnswer] = useState<AskResult | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setAnswer(await ask(text));
    setText('');
  }

  return (
    <>
      <PageTitle
        title="Informazioni sulla salute"
        intro="Accanto ai professionisti, mai al loro posto. Guide brevi da fonti istituzionali: non sostituiscono medico, farmacista o servizi del SSN e non fanno diagnosi."
      />

      <form onSubmit={(e) => void onSubmit(e)} className="rounded-2xl border border-bordo bg-superficie p-5">
        <label htmlFor="domanda" className="block text-lg font-bold">
          Cosa vuoi sapere?
        </label>
        <p id="domanda-aiuto" className="text-muted">
          Ad esempio: “fascicolo sanitario”, “attività fisica”, “emergenza”. La domanda non viene salvata.
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <input
            id="domanda"
            aria-describedby="domanda-aiuto"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={200}
            autoComplete="off"
            className="min-h-12 min-w-0 flex-1 rounded-xl border-2 border-bordo-forte px-4 text-lg"
          />
          <Button type="submit">
            <Search aria-hidden size={20} /> Cerca
          </Button>
        </div>
      </form>

      <div role="status" aria-live="polite" className="mt-4 space-y-4">
        {answer && !answer.screen.allowed && (
          <Alert tone={answer.screen.category === 'emergenza' ? 'danger' : 'warning'}>
            <p className="font-semibold">{REFUSALS[answer.screen.category]}</p>
          </Alert>
        )}
        {answer && answer.screen.allowed && answer.contents.length === 0 && (
          <Alert tone="info">
            Non ho una guida approvata su questo argomento. Per informazioni ufficiali consulta il sito della tua
            Regione o chiedi al tuo medico.
          </Alert>
        )}
        {answer?.contents.map((c) => <ContentCard key={c.id} c={c} />)}
      </div>

      <section className="mt-8" aria-labelledby="tutte">
        <h2 id="tutte" className="text-2xl font-bold text-petrolio">
          Tutte le guide disponibili
        </h2>
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {APPROVED_CONTENT.map((c) => (
            <li key={c.id}>
              <ContentCard c={c} />
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-8">
        <SafetyNotice />
      </div>
    </>
  );
}
