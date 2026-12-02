#!/usr/bin/env node
// Genera THIRD_PARTY_NOTICES.md (radice) e public/THIRD_PARTY_NOTICES.txt (copiato in dist da Vite)
// per l'albero delle dipendenze runtime: le voci di package-lock.json senza `dev: true`.
// Legge solo file locali (package-lock.json e node_modules): nessuna chiamata di rete.
// Uso: node scripts/third-party-notices.mjs   (dopo npm ci)

import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
const own = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

if (!lock.packages) {
  console.error('package-lock.json senza "packages" (lockfileVersion >= 2 richiesto).');
  process.exit(1);
}

const LICENSE_RE = /^(licen[cs]e|copying)(\.(md|txt|markdown))?$/i;
const NOTICE_RE = /^notice(\.(md|txt))?$/i;
const COPYRIGHT_RE = /(copyright\s*(\(c\)|©|\d{4})|^\s*(\(c\)|©)\s*\d{4}|copyright\s+[A-Z])/i;
const NOT_A_HOLDER_RE = /copyright (notice|owner|license|holders?\b(?! of))|copyright and license|copyright, patent|copyright statement|without limitation|this copyright/i;

const problems = [];
const entries = [];

for (const [key, meta] of Object.entries(lock.packages)) {
  if (key === '' || meta.dev === true || meta.link) continue;
  const dir = join(root, key);
  const name = key.replace(/^.*node_modules\//, '');
  if (!existsSync(dir)) {
    problems.push(`${name}: cartella assente (${key}). Eseguire npm ci.`);
    continue;
  }
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const files = readdirSync(dir);
  const licenseFiles = files.filter((f) => LICENSE_RE.test(f)).sort();
  const noticeFiles = files.filter((f) => NOTICE_RE.test(f)).sort();
  const license = typeof pkg.license === 'string' ? pkg.license : pkg.license?.type ?? meta.license ?? 'UNKNOWN';
  if (meta.license && meta.license !== license) {
    problems.push(`${name}: licenza diversa tra lockfile (${meta.license}) e package.json (${license}).`);
  }
  const licenseTexts = licenseFiles.map((f) => ({ file: f, text: readFileSync(join(dir, f), 'utf8').replace(/\r\n/g, '\n').trimEnd() }));
  // Alcuni pacchetti tengono il testo della licenza solo nel README (sezione "License").
  if (licenseFiles.length === 0) {
    const readme = files.find((f) => /^readme(\.(md|markdown|txt))?$/i.test(f));
    const text = readme ? readFileSync(join(dir, readme), 'utf8').replace(/\r\n/g, '\n') : '';
    const section = text.match(/^#{1,3}\s*licen[cs]e\s*\n([\s\S]*?)(?=^#{1,3}\s|(?![\s\S]))/im)?.[1]?.trim();
    if (readme && section) licenseTexts.push({ file: `${readme} (sezione License)`, text: section });
    else problems.push(`${name}: nessun file di licenza trovato.`);
  }
  const noticeTexts = noticeFiles.map((f) => ({ file: f, text: readFileSync(join(dir, f), 'utf8').replace(/\r\n/g, '\n').trimEnd() }));
  const copyright = [...new Set(
    [...noticeTexts, ...licenseTexts]
      .flatMap(({ text }) => text.split('\n'))
      .map((l) => l.trim())
      .filter((l) => COPYRIGHT_RE.test(l) && !NOT_A_HOLDER_RE.test(l) && l.length < 200),
  )];

  const notes = [];
  if (meta.devOptional) notes.push('devOptional nel lockfile: dipendenza peer opzionale (solo tipi), non inclusa nel bundle');
  if (meta.optional) notes.push('optional');

  entries.push({
    name,
    version: pkg.version ?? meta.version,
    license,
    repository: typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url ?? '',
    copyright,
    licenseTexts,
    noticeTexts,
    notes,
  });
}

// Strumenti di build (dev: true) che inseriscono una piccola parte del proprio codice nei file pubblicati.
// Si riporta solo la loro licenza principale; le dipendenze interne di Vite restano nel suo LICENSE.md completo.
const BUILD_EMBEDDED = [
  { name: 'tailwindcss', why: 'CSS di base (preflight) e utility generate nel foglio di stile pubblicato' },
  { name: 'vite', why: 'polyfill modulepreload nel bundle JavaScript', cut: /^# Licenses of bundled dependencies/m },
];
for (const b of BUILD_EMBEDDED) {
  const key = `node_modules/${b.name}`;
  const meta = lock.packages[key];
  const dir = join(root, key);
  if (!meta || !existsSync(dir)) {
    problems.push(`${b.name}: strumento di build non trovato (${key}).`);
    continue;
  }
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const files = readdirSync(dir).filter((f) => LICENSE_RE.test(f)).sort();
  if (files.length === 0) {
    problems.push(`${b.name}: nessun file di licenza trovato.`);
    continue;
  }
  const licenseTexts = files.map((f) => {
    let text = readFileSync(join(dir, f), 'utf8').replace(/\r\n/g, '\n');
    const at = b.cut ? text.search(b.cut) : -1;
    if (at > 0) text = text.slice(0, at);
    return { file: at > 0 ? `${f} (solo licenza principale)` : f, text: text.trimEnd() };
  });
  const copyright = [...new Set(
    licenseTexts.flatMap(({ text }) => text.split('\n')).map((l) => l.trim())
      .filter((l) => COPYRIGHT_RE.test(l) && !NOT_A_HOLDER_RE.test(l) && l.length < 200),
  )];
  entries.push({
    name: b.name,
    version: pkg.version,
    license: typeof pkg.license === 'string' ? pkg.license : meta.license ?? 'UNKNOWN',
    repository: typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url ?? '',
    copyright,
    licenseTexts,
    noticeTexts: [],
    notes: [`strumento di build (dev): ${b.why}`],
  });
}

entries.sort((a, b) => a.name.localeCompare(b.name));

if (problems.length) {
  console.error('Problemi:\n- ' + problems.join('\n- '));
  process.exit(1);
}

const fenceFor = (text) => {
  const longest = Math.max(2, ...[...text.matchAll(/`+/g)].map((m) => m[0].length));
  return '`'.repeat(longest + 1);
};

const intro = [
  `Componenti di terze parti distribuiti con ${own.name} (SaluteComune).`,
  'Albero runtime: voci di package-lock.json senza "dev": true, lette da node_modules.',
  'In più: tailwindcss e vite, strumenti di build che inseriscono una piccola parte del loro codice nei file pubblicati.',
  'Generato da scripts/third-party-notices.mjs: non modificare a mano.',
  'Ogni componente resta soggetto alla propria licenza, riportata integralmente sotto.',
  'Le licenze del progetto (PolyForm Noncommercial 1.0.0, CC BY-NC 4.0) non si applicano a questi componenti.',
];

// Markdown
const md = [];
md.push('# Third-party notices', '');
md.push(...intro.map((l) => `${l}  `), '');
md.push('| Pacchetto | Versione | Licenza | Note |', '|---|---|---|---|');
for (const e of entries) md.push(`| ${e.name} | ${e.version} | ${e.license} | ${e.notes.join('; ') || '—'} |`);
md.push('');
for (const e of entries) {
  md.push(`## ${e.name} ${e.version}`, '');
  md.push(`- Licenza: ${e.license}`);
  if (e.repository) md.push(`- Repository: ${e.repository.replace(/^git\+/, '')}`);
  md.push(`- Copyright: ${e.copyright.length ? e.copyright.join(' · ') : 'nessuna riga di copyright nel file di licenza'}`);
  if (e.notes.length) md.push(`- Note: ${e.notes.join('; ')}`);
  md.push('');
  for (const n of e.noticeTexts) {
    const f = fenceFor(n.text);
    md.push(`### ${n.file}`, '', `${f}text`, n.text, f, '');
  }
  for (const l of e.licenseTexts) {
    const f = fenceFor(l.text);
    md.push(`### ${l.file}`, '', `${f}text`, l.text, f, '');
  }
}

// Plain text
const sep = '='.repeat(72);
const txt = [];
txt.push('THIRD-PARTY NOTICES', '', ...intro, '');
for (const e of entries) txt.push(`- ${e.name} ${e.version} (${e.license})`);
txt.push('');
for (const e of entries) {
  txt.push(sep, `${e.name} ${e.version}`, `License: ${e.license}`);
  if (e.repository) txt.push(`Repository: ${e.repository.replace(/^git\+/, '')}`);
  for (const c of e.copyright) txt.push(`Copyright line: ${c}`);
  if (e.notes.length) txt.push(`Note: ${e.notes.join('; ')}`);
  txt.push(sep, '');
  for (const n of e.noticeTexts) txt.push(`--- ${n.file} ---`, n.text, '');
  for (const l of e.licenseTexts) txt.push(`--- ${l.file} ---`, l.text, '');
}

writeFileSync(join(root, 'THIRD_PARTY_NOTICES.md'), md.join('\n').trimEnd() + '\n');
writeFileSync(join(root, 'public', 'THIRD_PARTY_NOTICES.txt'), txt.join('\n').trimEnd() + '\n');
const buildCount = entries.filter((e) => e.notes.some((n) => n.startsWith('strumento di build'))).length;
console.log(`THIRD_PARTY_NOTICES.md e public/THIRD_PARTY_NOTICES.txt: ${entries.length - buildCount} pacchetti runtime + ${buildCount} strumenti di build.`);
for (const e of entries) console.log(`  ${e.name}@${e.version} ${e.license} — ${e.copyright.length} righe copyright, ${e.noticeTexts.length} NOTICE`);
