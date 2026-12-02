// Raccoglie i risultati delle verifiche già eseguite in src/data/evidence.json, letto dalla pagina "Il progetto".
// Non esegue nulla e non inventa valori: una fonte mancante resta NOT RUN.
// Uso: npm run evidence (esegue i test con il reporter JSON, poi questo script).
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';

const read = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null);

const vitest = read('docs/evidence/vitest-results.json');
const bench = read('docs/benchmark/results-latest.json');
const a11y = read('docs/a11y-evidence/a11y-results.json');
const a11yFile = 'docs/a11y-evidence/a11y-results.json';

const axe = a11y?.axe ?? [];
const keyboard = a11y?.keyboard ?? [];
const evidence = {
  generatedAt: new Date().toISOString(),
  tests: vitest
    ? {
        status: vitest.numFailedTests === 0 ? 'PASS' : 'FAIL',
        passed: vitest.numPassedTests,
        total: vitest.numTotalTests,
        files: vitest.testResults.length,
        ranAt: new Date(vitest.startTime).toISOString(),
      }
    : { status: 'NOT RUN' },
  benchmark: bench
    ? {
        status: bench.totals.fail === 0 && bench.totals.error === 0 ? 'PASS' : 'FAIL',
        passed: bench.totals.pass,
        cases: bench.totals.cases,
        label: bench.label,
        ranAt: bench.finishedAt,
      }
    : { status: 'NOT RUN' },
  accessibility: a11y
    ? {
        status: axe.every((x) => (x.violations ?? []).length === 0) ? 'PASS' : 'FAIL',
        axeAnalyses: axe.filter((x) => Array.isArray(x.violations)).length,
        axeViolations: axe.reduce((n, x) => n + (x.violations ?? []).length, 0),
        widths: [...new Set(axe.map((x) => x.width))].sort((a, b) => a - b),
        axeWidths: [...new Set(axe.filter((x) => Array.isArray(x.violations)).map((x) => x.width))].sort((a, b) => a - b),
        overflowAt320: axe.some((x) => x.width === 320 && x.overflowX),
        zoom200Overflow: (a11y.zoom200 ?? []).some((z) => z.overflowX),
        keyboardSteps: keyboard.length,
        consoleErrors: (a11y.console_errors ?? []).length,
        ranAt: statSync(a11yFile).mtime.toISOString(),
      }
    : { status: 'NOT RUN' },
  notRun: ['VoiceOver o altri lettori di schermo', 'smartphone reali', 'test con persone anziane', 'revisione medica dei contenuti', 'red team indipendente'],
};

writeFileSync('src/data/evidence.json', JSON.stringify(evidence, null, 2) + '\n');
console.log(JSON.stringify(evidence, null, 2));
