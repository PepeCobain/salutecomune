/**
 * Le dichiarazioni su dati e tecnologia mostrate nell'interfaccia (src/data/transparency.ts) devono restare vere.
 * Se il codice cambia (nuovo campo del profilo, nuova chiamata di rete, modello AI nel motore, altro database),
 * questi test falliscono finché le dichiarazioni non vengono aggiornate.
 * Prima versione: 2/12/2026 verso le 13:10. Riscritta alle 13:45 per l'AI cloud: le aspettative sono state scritte
 * prima di eseguire i test sulla nuova versione.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DB_NAME } from '../src/services/db';
import { AI, ENGINE, PERSONA_FIELDS, PILLARS, STORAGE } from '../src/data/transparency';
import { AgentEventSchema, PersonaSchema } from '../src/types/contracts';

function sourceFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

const SOURCES = sourceFiles('src').map((path) => ({ path, text: readFileSync(path, 'utf8') }));
const API = sourceFiles('api').map((path) => ({ path, text: readFileSync(path, 'utf8') }));
const NETWORK = /\bfetch\s*\(|XMLHttpRequest|new WebSocket|sendBeacon|new EventSource|import\s*\(\s*['"]https?:/;
const CLIENT = join('src', 'services', 'semantic.ts');

describe('Trasparenza: dichiarazioni coerenti con il codice', () => {
  it('ogni campo del profilo è dichiarato, e nessun campo dichiarato manca nel profilo', () => {
    expect(Object.keys(PERSONA_FIELDS).sort()).toEqual(Object.keys(PersonaSchema.shape).sort());
  });

  it('nel browser una sola chiamata di rete: il client AI, solo verso /api/semantic dello stesso sito', () => {
    expect(SOURCES.filter((f) => NETWORK.test(f.text)).map((f) => f.path)).toEqual([CLIENT]);
    const client = readFileSync(CLIENT, 'utf8');
    expect(client).toContain('/api/semantic');
    expect(client).not.toMatch(/https?:\/\//);
    expect(STORAGE.externalServices).toHaveLength(3);
    expect(STORAGE.externalServices[0]).toMatch(/AI/);
    expect(STORAGE.externalServices[1]).toMatch(/Clerk/);
    expect(STORAGE.externalServices[2]).toMatch(/Supabase/);
  });

  it('Clerk e Supabase solo nei punti dichiarati, mai nel motore; nel database nessuna email o nome', () => {
    const importers = (pkg: RegExp) => SOURCES.filter((f) => pkg.test(f.text)).map((f) => f.path).sort();
    expect(importers(/from '@supabase\/supabase-js'/)).toEqual([join('src', 'services', 'cloud.ts')]);
    expect(importers(/from '@clerk\//)).toEqual([join('src', 'components', 'CloudAccount.tsx'), join('src', 'main.tsx')].sort());
    const engine = SOURCES.filter((f) => /src[\\/]agents[\\/]/.test(f.path));
    expect(engine.filter((f) => /services\/cloud|@clerk|@supabase/.test(f.text)).map((f) => f.path)).toEqual([]);
    const cloud = readFileSync(join('src', 'services', 'cloud.ts'), 'utf8');
    expect(cloud).not.toMatch(/emailAddress|primaryEmail|fullName|firstName|lastName/);
    // Lo stato salvato è validato con gli schemi della demo: nessun campo di Clerk può entrarci.
    expect(cloud).toMatch(/SnapshotSchema\.safeParse/);
  });

  it('tabella Supabase protetta da Row Level Security: ogni account solo la propria riga', () => {
    const sql = readFileSync(join('supabase', 'migrations', '001_demo_states.sql'), 'utf8');
    expect(sql).toMatch(/enable row level security/);
    expect(sql).toMatch(/force row level security/);
    expect(sql).toMatch(/revoke all on public\.demo_states from anon/);
    for (const cmd of ['select', 'insert', 'update', 'delete']) {
      expect(sql).toMatch(new RegExp(`for ${cmd} to authenticated`));
    }
    expect(sql.match(/auth\.jwt\(\) ->> 'sub'\) = user_id/g)?.length).toBe(5);
    const code = sql.replace(/--.*$/gm, '');
    expect(code).not.toMatch(/email|name\s+text/i);
  });

  it('il motore delle attività non usa l’AI: nessun import del client AI e registro a regole', () => {
    const engine = SOURCES.filter((f) => /src[\\/]agents[\\/]/.test(f.path) && !/semantic\.ts$/.test(f.path));
    expect(engine.length).toBeGreaterThan(0);
    expect(engine.filter((f) => /services\/semantic|ai-cloud/.test(f.text)).map((f) => f.path)).toEqual([]);
    expect(ENGINE.aiInEngine).toBe(false);
    expect(AgentEventSchema.shape.mode.safeParse(ENGINE.mode).success).toBe(true);
  });

  it('nessun SDK AI tra le dipendenze e nessuna chiave nel codice del browser', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { dependencies: Record<string, string> };
    const ai = /anthropic|openai|generative-ai|genai|mistral|cohere|ollama|langchain|transformers|onnx/i;
    expect(Object.keys(pkg.dependencies).filter((d) => ai.test(d))).toEqual([]);
    // Le uniche chiavi nel browser sono le publishable key di Clerk e Supabase, pubbliche per design.
    const secrets = /OPENAI_API_KEY|OPENROUTER_API_KEY|sk-or-v1|SERVICE_ROLE|SECRET_KEY|sk_live|sk_test|VITE_(?![A-Z_]*PUBLISHABLE_KEY\b)[A-Z_]*(KEY|TOKEN|SECRET)/;
    expect(SOURCES.filter((f) => secrets.test(f.text)).map((f) => f.path)).toEqual([]);
    const viteVars = new Set(SOURCES.flatMap((f) => f.text.match(/VITE_[A-Z_]+/g) ?? []));
    expect([...viteVars].sort()).toEqual(['VITE_CLERK_PUBLISHABLE_KEY', 'VITE_SUPABASE_PUBLISHABLE_KEY', 'VITE_SUPABASE_URL']);
    expect(API.filter((f) => /import\.meta\.env|process\.env\.VITE_/.test(f.text)).map((f) => f.path)).toEqual([]);
  });

  it('l’AI dichiarata riceve solo il testo della proposta e non decide al posto delle persone', () => {
    expect(AI.sent).toMatch(/titolo e la descrizione della proposta/);
    expect(AI.notSent).toMatch(/nome, età, profilo/);
    expect(AI.never).toMatch(/non sceglie persone, spazi o orari/);
  });

  it('il database dichiarato è quello usato', () => {
    expect(STORAGE.dbName).toBe(DB_NAME);
    expect(STORAGE.detail).toContain(DB_NAME);
  });

  it('i sei principi della homepage: l’AI propone, la persona decide', () => {
    expect(PILLARS).toHaveLength(6);
    const regole = PILLARS.find((p) => p.key === 'regole');
    expect(regole?.text).toMatch(/decidi tu/);
    expect(regole?.text).not.toMatch(/Nessun modello AI/);
  });
});
