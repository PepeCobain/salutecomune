import { Check, Flag } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { exploreActivities, type Suggestion } from '../agents/activities';
import { ActivityFacts, InterestTags, ReadAloud, ReportPanel, StatusMessage, activitySpeech } from '../components/activity';
import { JoinConfirm, WhySuggested, suggestionReasons, type Message } from '../components/suggestion';
import { Button, Card, PageTitle } from '../components/ui';
import { useDemo } from '../stores/demo';

function ExploreCard({ s, onMessage }: { s: Suggestion; onMessage: (m: Message) => void }) {
  const [confirming, setConfirming] = useState(false);
  const [reporting, setReporting] = useState(false);
  const a = s.activity;
  const why = suggestionReasons(s);
  const full = s.freeSeats === 0;

  return (
    <Card>
      <h3 className="text-xl font-bold text-petrolio">{a.title}</h3>
      <p className="mt-2">{a.description}</p>
      <WhySuggested s={s} why={why} />
      <ActivityFacts activity={a} />
      <div className="mt-3">
        <InterestTags ids={a.interestIds} />
      </div>

      {s.joined ? (
        <p className="mt-4 flex flex-wrap items-center gap-2 font-semibold text-primario">
          <Check aria-hidden size={20} /> Partecipi.{' '}
          <Link to="/portale/settimana" className="inline-flex min-h-12 items-center underline underline-offset-4">
            Vai a La mia settimana
          </Link>
        </p>
      ) : confirming ? (
        <JoinConfirm
          activity={a}
          onCancel={() => setConfirming(false)}
          onDone={(_code, m) => {
            setConfirming(false);
            onMessage(m);
          }}
        />
      ) : (
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={() => setConfirming(true)} disabled={full}>
            {full ? 'Posti esauriti' : 'Partecipo'}
          </Button>
          <ReadAloud text={activitySpeech(a, why)} />
          <Button variant="ghost" onClick={() => setReporting(true)} aria-expanded={reporting}>
            <Flag aria-hidden size={20} /> Segnala un problema
          </Button>
        </div>
      )}

      {reporting && (
        <ReportPanel
          activity={a}
          onClose={(sent) => {
            setReporting(false);
            if (sent)
              onMessage({
                tone: 'info',
                text: 'Segnalazione inviata alla moderazione umana. Non vedrai più questa attività.',
              });
          }}
        />
      )}
    </Card>
  );
}

export function ExplorePage() {
  const personas = useDemo((s) => s.personas);
  const activities = useDemo((s) => s.activities);
  const reports = useDemo((s) => s.reports);
  const current = useDemo((s) => s.currentPersonaId);
  const [message, setMessage] = useState<Message>(null);

  const { suggested, others } = exploreActivities({ personas, activities, reports }, current ?? '', new Date());
  const grid = 'grid gap-4 xl:grid-cols-2';

  return (
    <>
      <PageTitle
        title="Esplora"
        intro="Attività proposte da persone del quartiere. Ti suggeriamo attività, non profili personali: partecipi solo se vuoi."
      />
      <StatusMessage message={message} />

      <section aria-labelledby="suggerite" className="mt-4">
        <h2 id="suggerite" className="text-2xl font-bold text-petrolio">
          Suggerite per te
        </h2>
        <p className="mt-1 text-muted">Contano i tuoi interessi, quello che sai fare e il tuo quartiere. Età, genere, aspetto, religione e salute non contano.</p>
        {suggested.length === 0 ? (
          <Card className="mt-3">
            <p>Per ora nessuna attività in linea con i tuoi interessi.</p>
            <p className="mt-2">
              <Link to="/portale/proponi" className="font-semibold text-primario underline underline-offset-4">
                Proponi tu un’attività
              </Link>{' '}
              oppure{' '}
              <Link to="/portale/interessi" className="font-semibold text-primario underline underline-offset-4">
                aggiorna i tuoi interessi
              </Link>
              .
            </p>
          </Card>
        ) : (
          <ul className={`mt-3 ${grid}`}>
            {suggested.map((s) => (
              <li key={s.activity.id}>
                <ExploreCard s={s} onMessage={setMessage} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {others.length > 0 && (
        <section aria-labelledby="altre" className="mt-10">
          <h2 id="altre" className="text-2xl font-bold text-petrolio">
            Altre attività nel quartiere
          </h2>
          <ul className={`mt-3 ${grid}`}>
            {others.map((s) => (
              <li key={s.activity.id}>
                <ExploreCard s={s} onMessage={setMessage} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
