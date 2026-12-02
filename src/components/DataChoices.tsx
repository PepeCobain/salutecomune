import { AI, DATA_EXCLUDED, DATA_NOT_STORED, DATA_STORED, ENGINE, IDENTITY, PERSONA_FIELDS, STORAGE } from '../data/transparency';
import { AiStatusLine } from './AiStatus';

/** "I tuoi dati, le tue scelte": generato da src/data/transparency.ts, l'unica fonte delle dichiarazioni. */
export function DataChoices({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? 'h2' : 'h3';
  const S = headingLevel === 2 ? 'h3' : 'h4';
  const used = Object.values(PERSONA_FIELDS).filter((f) => f.usedForSuggestions);
  const age = PERSONA_FIELDS.age;
  return (
    <section id="dati" aria-labelledby="dati-titolo" className="scroll-mt-6 rounded-2xl border border-bordo bg-superficie p-5 sm:p-6">
      <H id="dati-titolo" className="text-2xl font-bold text-petrolio">
        I tuoi dati, le tue scelte
      </H>
      <p className="mt-2 max-w-3xl">Quello che segue descrive questa versione del prototipo, così com’è configurata oggi.</p>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div>
          <S className="text-lg font-bold text-petrolio">Cosa usa il motore delle attività</S>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            {used.map((f) => (
              <li key={f.label}>
                <strong>{f.label}</strong>: {f.use}
              </li>
            ))}
            <li>
              <strong>{age.label}</strong>: {age.use}
            </li>
            <li>
              <strong>Titolo e descrizione delle tue proposte</strong>: per riconoscere gli interessi e per i controlli di
              sicurezza.
            </li>
          </ul>
          <p className="mt-2 text-muted">{ENGINE.short}.</p>
        </div>
        <div>
          <S className="text-lg font-bold text-petrolio">Cosa non raccogliamo e non usiamo</S>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            {DATA_EXCLUDED.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
        <div>
          <S className="text-lg font-bold text-petrolio">Cosa resta salvato</S>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            {DATA_STORED.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          <p className="mt-3 font-semibold">Non viene salvato:</p>
          <ul className="mt-1 list-disc space-y-1 pl-6">
            {DATA_NOT_STORED.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
        <dl className="space-y-3">
          <div>
            <dt className="text-lg font-bold text-petrolio">Dove risiedono</dt>
            <dd>
              {STORAGE.where}. {STORAGE.detail}
            </dd>
          </div>
          <div>
            <dt className="text-lg font-bold text-petrolio">Nel cloud</dt>
            <dd>{STORAGE.cloud}</dd>
          </div>
          <div>
            <dt className="text-lg font-bold text-petrolio">Servizi esterni che ricevono dati</dt>
            <dd>{STORAGE.externalServicesText}</dd>
          </div>
          <div>
            <dt className="text-lg font-bold text-petrolio">Chi vi accede</dt>
            <dd>{STORAGE.access}</dd>
          </div>
          <div>
            <dt className="text-lg font-bold text-petrolio">Come cancellarli</dt>
            <dd>{STORAGE.deletion}</dd>
          </div>
          <div>
            <dt className="text-lg font-bold text-petrolio">Identità</dt>
            <dd>
              {IDENTITY.today} {IDENTITY.pilot}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 rounded-xl border-2 border-civico p-4 sm:p-5">
        <S className="text-lg font-bold text-petrolio">{AI.title}</S>
        <AiStatusLine />
        <dl className="mt-3 grid gap-3 md:grid-cols-2">
          <div>
            <dt className="font-bold text-petrolio">Cosa fa</dt>
            <dd>{AI.scope}</dd>
          </div>
          <div>
            <dt className="font-bold text-petrolio">Cosa riceve</dt>
            <dd>
              {AI.sent} {AI.notSent}
            </dd>
          </div>
          <div>
            <dt className="font-bold text-petrolio">Cosa restituisce</dt>
            <dd>{AI.returns}</dd>
          </div>
          <div>
            <dt className="font-bold text-petrolio">Conservazione</dt>
            <dd>{AI.retention}</dd>
          </div>
          <div>
            <dt className="font-bold text-petrolio">Cosa non fa mai</dt>
            <dd>{AI.never}</dd>
          </div>
          <div>
            <dt className="font-bold text-petrolio">Se non è attiva</dt>
            <dd>{AI.fallback}</dd>
          </div>
        </dl>
        <p className="mt-3 text-muted">{AI.where}</p>
      </div>
    </section>
  );
}
