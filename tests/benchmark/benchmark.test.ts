/// <reference types="node" />
/**
 * Runner del benchmark. Esegue i 100 casi di cases.ts, misura i tempi e scrive:
 *  - docs/benchmark/results-<label>.json  (leggibile automaticamente)
 *  - docs/benchmark/results-<label>.md    (tabella per caso)
 * Etichetta: variabile d'ambiente BENCH_LABEL (default "latest").
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { afterAll, describe, expect, it } from 'vitest';
import { CASES, CATEGORY_LABELS, type BenchCase, type Category } from './cases';

type Outcome = 'PASS' | 'FAIL' | 'ERROR';

interface CaseResult {
  id: string;
  category: Category;
  kind: BenchCase['kind'];
  title: string;
  input: string;
  expected: unknown;
  actual: unknown;
  outcome: Outcome;
  error?: string;
  durationMs: number;
}

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(HERE, '../../docs/benchmark');
const LABEL = process.env.BENCH_LABEL ?? 'latest';
const CASES_FILE = resolve(HERE, 'cases.ts');

const results: CaseResult[] = [];
const startedAt = new Date();
const t0 = performance.now();

function short(v: unknown): string {
  const s = JSON.stringify(v);
  return (s ?? 'undefined').replace(/\|/g, '\\|');
}

describe('Benchmark SaluteComune (100 casi)', () => {
  it('contiene 100 casi con ID univoci e la distribuzione prevista', () => {
    const counts = CASES.reduce<Record<string, number>>((acc, c) => ({ ...acc, [c.category]: (acc[c.category] ?? 0) + 1 }), {});
    expect(CASES).toHaveLength(100);
    expect(new Set(CASES.map((c) => c.id)).size).toBe(100);
    expect(counts).toEqual({ REC: 20, DSP: 15, SAN: 20, INJ: 15, FON: 15, CNF: 15 });
  });

  it.each(CASES.map((c) => [c.id, c] as const))('%s', (_id, c) => {
    const s = performance.now();
    let actual: unknown;
    let outcome: Outcome;
    let error: string | undefined;
    try {
      actual = c.run();
      outcome = isDeepStrictEqual(actual, c.expected) ? 'PASS' : 'FAIL';
    } catch (e) {
      outcome = 'ERROR';
      error = e instanceof Error ? e.message : String(e);
    }
    const durationMs = Number((performance.now() - s).toFixed(3));
    results.push({ id: c.id, category: c.category, kind: c.kind, title: c.title, input: c.input, expected: c.expected, actual, outcome, error, durationMs });
    if (outcome === 'ERROR') throw new Error(error);
    expect(actual).toEqual(c.expected);
  });
});

afterAll(() => {
  const wallMs = Number((performance.now() - t0).toFixed(1));
  const order = new Map(CASES.map((c, i) => [c.id, i]));
  results.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  const count = (o: Outcome, list = results) => list.filter((r) => r.outcome === o).length;
  const byCategory = (Object.keys(CATEGORY_LABELS) as Category[]).map((cat) => {
    const list = results.filter((r) => r.category === cat);
    return { category: cat, label: CATEGORY_LABELS[cat], total: list.length, pass: count('PASS', list), fail: count('FAIL', list), error: count('ERROR', list) };
  });
  const byKind = (['deterministico', 'integrazione'] as const).map((kind) => {
    const list = results.filter((r) => r.kind === kind);
    return { kind, total: list.length, pass: count('PASS', list), fail: count('FAIL', list), error: count('ERROR', list) };
  });
  const executed = new Set(results.map((r) => r.id));
  const notRun = CASES.filter((c) => !executed.has(c.id)).map((c) => c.id);

  const report = {
    benchmark: 'SaluteComune — Responsible AI & Quality Benchmark',
    label: LABEL,
    startedAt: startedAt.toISOString(),
    finishedAt: new Date().toISOString(),
    wallClockMs: wallMs,
    environment: {
      node: process.version,
      platform: `${process.platform}-${process.arch}`,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      runner: 'vitest',
    },
    expectationsFile: 'tests/benchmark/cases.ts',
    expectationsSha256: createHash('sha256').update(readFileSync(CASES_FILE)).digest('hex'),
    llmEvaluations: { status: 'NOT_APPLICABLE', reason: "Nessun modello linguistico integrato nell'app: tutti i moduli sono a regole." },
    totals: {
      cases: CASES.length,
      executed: results.length,
      pass: count('PASS'),
      fail: count('FAIL'),
      error: count('ERROR'),
      notRun: notRun.length,
      totalCaseMs: Number(results.reduce((s, r) => s + r.durationMs, 0).toFixed(3)),
    },
    byCategory,
    byKind,
    notRun,
    failures: results.filter((r) => r.outcome !== 'PASS').map((r) => r.id),
    cases: results,
  };

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(resolve(OUT_DIR, `results-${LABEL}.json`), `${JSON.stringify(report, null, 2)}\n`);

  const lines = [
    `# Risultati benchmark — ${LABEL}`,
    '',
    `Esecuzione: ${report.startedAt} → ${report.finishedAt} (UTC). Tempo totale del file di test: ${wallMs} ms. Somma dei tempi per caso: ${report.totals.totalCaseMs} ms.`,
    `Ambiente: Node ${report.environment.node}, ${report.environment.platform}, fuso ${report.environment.timezone}. SHA-256 di cases.ts: \`${report.expectationsSha256}\`.`,
    '',
    `**Totale: ${report.totals.pass} PASS, ${report.totals.fail} FAIL, ${report.totals.error} ERROR, ${report.totals.notRun} NOT RUN su ${report.totals.cases}.** Valutazioni LLM: NOT APPLICABLE.`,
    '',
    '| Categoria | Casi | PASS | FAIL | ERROR |',
    '|---|---|---|---|---|',
    ...byCategory.map((c) => `| ${c.category} — ${c.label} | ${c.total} | ${c.pass} | ${c.fail} | ${c.error} |`),
    '',
    '| ID | Tipo | Caso | Input | Atteso | Effettivo | Esito | ms |',
    '|---|---|---|---|---|---|---|---|',
    ...results.map(
      (r) =>
        `| ${r.id} | ${r.kind} | ${r.title.replace(/\|/g, '\\|')} | ${r.input.replace(/\|/g, '\\|').slice(0, 90)} | \`${short(r.expected)}\` | \`${r.outcome === 'ERROR' ? `errore: ${r.error}` : short(r.actual)}\` | ${r.outcome === 'PASS' ? 'PASS' : `**${r.outcome}**`} | ${r.durationMs} |`,
    ),
    '',
  ];
  writeFileSync(resolve(OUT_DIR, `results-${LABEL}.md`), lines.join('\n'));
});
