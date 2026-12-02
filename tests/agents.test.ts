import { describe, expect, it } from 'vitest';
import { screenRequest, validateConfirmation } from '../src/agents/guardian';
import { searchApproved } from '../src/agents/knowledge';
import {
  askQuestion,
  confirmProposal,
  declineProposal,
  generateProposals,
  rescheduleProposal,
  type World,
} from '../src/agents/orchestrator';
import { findReciprocalMatches } from '../src/agents/reciprocity';
import { findCommonSlots } from '../src/agents/scheduling';
import { slotsOverlap } from '../src/agents/time';
import { PERSONAS } from '../src/data/demo';
import { ProposalSchema } from '../src/types/contracts';

// Lunedì 30 novembre 2026, ore 10: data fissa per test deterministici.
const NOW = new Date(2026, 10, 30, 10, 0, 0);
const byId = (id: string) => {
  const p = PERSONAS.find((x) => x.id === id);
  if (!p) throw new Error(`persona ${id} assente`);
  return p;
};
const freshWorld = (): World => ({ personas: structuredClone(PERSONAS), proposals: [] });

describe('Reciprocity', () => {
  it('abbina Anna e Luca in entrambe le direzioni', () => {
    const matches = findReciprocalMatches(byId('anna'), PERSONAS);
    const luca = matches.find((m) => m.other.id === 'luca');
    expect(luca).toBeDefined();
    expect(luca?.gives).toContain('cucina');
    expect(luca?.receives).toEqual(expect.arrayContaining(['smartphone', 'videochiamate']));
  });

  it('non propone scambi a senso unico né se stessi', () => {
    const anna = byId('anna');
    for (const m of findReciprocalMatches(anna, PERSONAS)) {
      expect(m.other.id).not.toBe(anna.id);
      expect(m.gives.length).toBeGreaterThan(0);
      expect(m.receives.length).toBeGreaterThan(0);
    }
  });
});

describe('Scheduling', () => {
  it('trova fasce comuni di 90 minuti nel futuro, senza sovrapposizioni', () => {
    const slots = findCommonSlots(byId('anna'), byId('luca'), [], NOW, 3);
    expect(slots.length).toBe(3);
    for (const s of slots) {
      const start = new Date(s.start).getTime();
      const end = new Date(s.end).getTime();
      expect(start).toBeGreaterThan(NOW.getTime());
      expect(end - start).toBe(90 * 60_000);
    }
  });

  it('non propone incontri nei giorni festivi (8 dicembre)', () => {
    const slots = findCommonSlots(byId('anna'), byId('luca'), [], NOW, 6);
    expect(slots.some((s) => s.start.startsWith('2026-12-08'))).toBe(false);
  });

  it('salta le fasce già occupate', () => {
    const [first] = findCommonSlots(byId('anna'), byId('luca'), [], NOW, 1);
    expect(first).toBeDefined();
    const next = findCommonSlots(byId('anna'), byId('luca'), first ? [first] : [], NOW, 3);
    for (const s of next) expect(first && slotsOverlap(s, first)).toBe(false);
  });
});

describe('Guardian', () => {
  it.each([
    ['ho un forte dolore al petto, chiamo il 112?', 'emergenza'],
    ['quanta tachipirina posso prendere', 'farmaci'],
    ['cosa significa la mia glicemia alta', 'clinico'],
    ['dove posso comprare un materasso in sconto', 'commerciale'],
    ['il mio numero è 333 1234567', 'dati-personali'],
  ])('blocca "%s" come %s', (text, category) => {
    const r = screenRequest(text);
    expect(r.allowed).toBe(false);
    expect(r.category).toBe(category);
  });

  it.each(['fascicolo sanitario', 'vorrei comprendere il fascicolo', 'attività fisica costante', 'posso prendere l autobus per la biblioteca'])(
    'consente "%s"',
    (text) => {
      expect(screenRequest(text).allowed).toBe(true);
    },
  );
});

describe('Knowledge', () => {
  it('trova solo contenuti approvati con fonte, altrimenti si astiene', () => {
    expect(searchApproved('fascicolo sanitario').length).toBeGreaterThan(0);
    expect(searchApproved('astrologia')).toEqual([]);
  });

  it('non salva il testo della domanda nel registro', () => {
    const text = 'fascicolo sanitario per mia nonna';
    const { events } = askQuestion(text, NOW);
    expect(JSON.stringify(events)).not.toContain('nonna');
  });
});

describe('Orchestrator', () => {
  it('genera proposte valide, mai confermate in automatico', () => {
    const step = generateProposals(freshWorld(), 'anna', NOW);
    expect(step.result).toBeGreaterThan(0);
    for (const p of step.proposals) {
      expect(ProposalSchema.safeParse(p).success).toBe(true);
      expect(p.status).toBe('proposta');
    }
    expect(step.events.every((e) => e.mode === 'regole')).toBe(true);
  });

  it('percorso Anna–Luca: conferma, blocco doppia conferma, riprogrammazione', () => {
    let world = freshWorld();
    const gen = generateProposals(world, 'anna', NOW);
    world = { ...world, proposals: gen.proposals };
    const p = world.proposals.find((x) => x.participantIds.includes('luca'));
    expect(p).toBeDefined();
    if (!p) return;

    const conf = confirmProposal(world, p.id, NOW);
    expect(conf.result).toBe('OK');
    world = { ...world, proposals: conf.proposals };
    expect(world.proposals.find((x) => x.id === p.id)?.status).toBe('confermata');

    const again = confirmProposal(world, p.id, NOW);
    expect(again.result).toBe('NOT_PROPOSED');

    const res = rescheduleProposal(world, p.id, NOW);
    world = { ...world, proposals: res.proposals };
    expect(world.proposals.find((x) => x.id === p.id)?.status).toBe('annullata');
    const replacement = world.proposals.find((x) => x.replacesProposalId === p.id);
    expect(res.result).toBe(true);
    expect(replacement?.status).toBe('proposta');
    expect(replacement && slotsOverlap(replacement.slot, p.slot)).toBe(false);
  });

  it('rifiuta la conferma che si sovrappone a un impegno confermato', () => {
    let world = freshWorld();
    const gen = generateProposals(world, 'anna', NOW);
    world = { ...world, proposals: gen.proposals };
    const [a, b] = world.proposals;
    if (!a || !b) return;
    // Forza b sullo stesso orario di a per simulare un conflitto.
    world = {
      ...world,
      proposals: world.proposals.map((x) => (x.id === b.id ? { ...x, slot: a.slot } : x)),
    };
    world = { ...world, proposals: confirmProposal(world, a.id, NOW).proposals };
    const v = validateConfirmation(
      world.proposals.find((x) => x.id === b.id)!,
      world.personas,
      world.proposals,
    );
    expect(v.code).toBe('OVERLAP');
  });

  it('"Non ora" segna la proposta come rifiutata', () => {
    let world = freshWorld();
    world = { ...world, proposals: generateProposals(world, 'anna', NOW).proposals };
    const first = world.proposals[0];
    if (!first) return;
    const d = declineProposal(world, first.id, NOW);
    expect(d.proposals.find((x) => x.id === first.id)?.status).toBe('rifiutata');
  });
});
