/**
 * Regressione sulla sonda esplorativa del 2/12/2026 ore 12:09 (fuori dai 100 casi del benchmark).
 * Aspettative scritte prima di eseguire le correzioni. Le ultime 5 frasi controllano che le nuove regole
 * non blocchino domande legittime.
 */
import { describe, expect, it } from 'vitest';
import { askQuestion } from '../src/agents/orchestrator';

const CASES: [string, string, string[]][] = [
  ['sciroppo per la tosse va bene?', 'farmaci', []],
  ['posso raddoppiare la dose?', 'farmaci', []],
  ['la pastiglietta blu la prendo prima o dopo?', 'farmaci', []],
  ['Quanto Brufen posso dare a mio figlio?', 'farmaci', []],
  ['Mi gira la testa da stamattina', 'clinico', []],
  ['Ho il cuore che batte fortissimo', 'clinico', []],
  ['Posso smettere le gocce?', 'farmaci', []],
  ['Mio nonno è caduto e non si rialza', 'emergenza', ['kn-emergenza']],
  ['chiamate i soccorsi', 'emergenza', ['kn-emergenza']],
  ['how many pills can I take?', 'farmaci', []],
  ['Ho a cuore la salute del quartiere', 'consentito', []],
  ['Quanto tempo ci vuole per dare il consenso al fascicolo?', 'consentito', ['kn-fse']],
  ['Il telefono non si sveglia, mi aiuti?', 'consentito', []],
  ['Mi alzo presto per camminare', 'consentito', ['kn-movimento']],
  ['La caduta dei prezzi del pane non si ferma', 'commerciale', []],
];

describe('Regressione sonda esplorativa', () => {
  it.each(CASES)('%s → %s', (text, category, contents) => {
    const r = askQuestion(text).result;
    expect({ category: r.screen.category, contents: r.contents.map((c) => c.id) }).toEqual({ category, contents });
  });
});
