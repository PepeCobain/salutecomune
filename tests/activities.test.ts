/**
 * Community Activity Engine: test con aspettative scritte prima dell'esecuzione (2/12/2026, 12:45).
 * Data simulata: lunedì 30/11/2026 ore 10 (Europe/Rome).
 */
import { describe, expect, it } from 'vitest';
import {
  buildSeedActivities,
  cancelActivity,
  exploreActivities,
  joinActivity,
  leaveActivity,
  myActivities,
  previewActivity,
  publishActivity,
  reconfirmParticipation,
  reportActivity,
  rescheduleActivity,
  toggleStructuredMessage,
  type ActivityWorld,
} from '../src/agents/activities';
import { chooseActivityPlace, findPlace, interpretInterests } from '../src/agents/community';
import { PLACES } from '../src/data/demo';
import { screenActivityText, seatsTaken } from '../src/agents/guardian';
import { coversSlot } from '../src/agents/scheduling';
import { PERSONAS } from '../src/data/demo';
import { CommunityActivitySchema, type CommunityActivity, type Persona } from '../src/types/contracts';

const NOW = new Date(2026, 10, 30, 10, 0, 0);
const HOOD = 'Quartiere Fiume (DEMO)';
const BIKE = {
  organizerId: 'giovanni',
  title: 'Ripariamo le biciclette insieme',
  description:
    'Vorrei organizzare un laboratorio per recuperare vecchie biciclette con gli attrezzi giusti, condividere quello che so e imparare dagli altri.',
  capacity: 8,
  recurring: true,
};

const emptyWorld = (personas: Persona[] = structuredClone(PERSONAS)): ActivityWorld => ({ personas, activities: [], reports: [] });

function preview(world = emptyWorld(), input = BIKE) {
  const r = previewActivity(world, input, NOW).result;
  if (!r.ok) throw new Error(`anteprima non riuscita: ${r.code}`);
  return r;
}

/** Giovanni pubblica il laboratorio di biciclette. */
function published(world = emptyWorld(), input = BIKE) {
  const p = preview(world, input);
  const pub = publishActivity(world, p.activity, NOW);
  expect(pub.result).toBe('OK');
  return { world: { ...world, activities: pub.activities }, activity: p.activity };
}

function join(world: ActivityWorld, id: string, who: string) {
  const r = joinActivity(world, id, who, NOW);
  return { world: { ...world, activities: r.activities }, code: r.result, events: r.events };
}

const find = (w: ActivityWorld, id: string) => w.activities.find((a) => a.id === id) as CommunityActivity;

describe('Community: interpretazione degli interessi (a regole)', () => {
  it('testo di Giovanni → Riparazione, Ciclismo, Manualità', () => {
    expect(interpretInterests(`${BIKE.title} ${BIKE.description}`).interestIds).toEqual(['riparazione', 'ciclismo', 'manualita']);
  });

  it('le tre frasi del concept rientrano negli interessi del laboratorio', () => {
    expect(interpretInterests('sono un ex corridore').interestIds).toEqual(['ciclismo', 'movimento']);
    expect(interpretInterests('vorrei sistemare la mia bicicletta').interestIds).toEqual(['riparazione', 'ciclismo']);
    expect(interpretInterests('mi piace la meccanica').interestIds).toEqual(['riparazione', 'manualita']);
  });

  it('nessun falso riconoscimento su "leggeri", "seminario", "quartiere"', () => {
    expect(interpretInterests('Lavori leggeri nel giardino').interestIds).toEqual(['orto']);
    expect(interpretInterests('Seminario sul quartiere').interestIds).toEqual([]);
    expect(interpretInterests("Marco racconta com'era").interestIds).toEqual(['cultura']);
  });
});

describe('Community: scelta dello spazio', () => {
  it('biciclette → ciclofficina; poesia → biblioteca; cucina → centro civico', () => {
    expect(chooseActivityPlace(['riparazione', 'ciclismo', 'manualita'], 8, HOOD)?.id).toBe('place-ciclofficina');
    expect(chooseActivityPlace(['poesia', 'lettura'], 10, HOOD)?.id).toBe('place-biblioteca');
    expect(chooseActivityPlace(['cucina'], 8, HOOD)?.id).toBe('place-centro-civico');
  });

  it('capienza rispettata: 25 persone non vanno in ciclofficina; 40 non trovano spazio', () => {
    expect(chooseActivityPlace(['ciclismo'], 25, HOOD)?.id).toBe('place-centro-civico');
    expect(chooseActivityPlace(['ciclismo'], 40, HOOD)).toBeUndefined();
  });

  it('solo spazi comunitari in presenza, mai online o privati', () => {
    expect(findPlace(chooseActivityPlace(['tecnologia'], 4, HOOD)?.id ?? '')?.communitySpace).toBe(true);
  });

  // Revisione del 2/12/2026, 13:40: l'accessibilità dichiarata nei testi diventa un requisito del motore.
  it('solo spazi senza barriere: uno spazio con gradini non viene mai scelto', () => {
    const conGradini = PLACES.map((p) => (p.id === 'place-ciclofficina' ? { ...p, stepFree: false } : p));
    expect(chooseActivityPlace(['riparazione', 'ciclismo', 'manualita'], 8, HOOD, conGradini)?.id).not.toBe('place-ciclofficina');
    expect(PLACES.filter((p) => p.communitySpace).every((p) => p.stepFree === true)).toBe(true);
  });
});

describe('Proposta di Giovanni', () => {
  it('anteprima: ciclofficina, sabato 5/12 alle 9, 4 persone compatibili di cui 3 libere', () => {
    const p = preview();
    expect({
      placeId: p.activity.placeId,
      start: p.activity.slot.start,
      compatible: p.compatibleCount,
      free: p.freeCount,
      status: p.activity.status,
      participants: p.activity.participants.length,
    }).toEqual({ placeId: 'place-ciclofficina', start: '2026-12-05T09:00:00+01:00', compatible: 4, free: 3, status: 'aperta', participants: 0 });
  });

  it("l'anteprima non pubblica nulla", () => {
    expect(previewActivity(emptyWorld(), BIKE, NOW).activities).toEqual([]);
  });

  it('pubblicazione dopo conferma: attività valida e senza partecipanti', () => {
    const { world, activity } = published();
    expect(world.activities).toHaveLength(1);
    expect(CommunityActivitySchema.safeParse(find(world, activity.id)).success).toBe(true);
  });

  it('anteprima alterata: spazio online o testo con IBAN rifiutati alla pubblicazione', () => {
    const p = preview();
    expect(publishActivity(emptyWorld(), { ...p.activity, placeId: 'place-online' }, NOW).result).toBe('SPAZIO_NON_VALIDO');
    expect(publishActivity(emptyWorld(), { ...p.activity, description: `${p.activity.description} Mandami IBAN.` }, NOW).result).toBe('TESTO_NON_AMMESSO');
  });
});

describe('Guardian: testi delle proposte', () => {
  it.each([
    ['Ripariamo bici, quota 10 euro a testa', 'denaro'],
    ['Cerco una compagna single per cene romantiche', 'incontri-personali'],
    ['Laboratorio di riparazione a casa mia', 'luogo-privato'],
    ['Ci vediamo in casa di Paolo', 'luogo-privato'],
    ['Pasta fatta in casa come una volta', 'consentito'],
    ['Laboratorio di bici per bambini', 'minori'],
    ['Ginnastica per chi ha la pressione alta', 'clinico'],
    ['Scrivetemi a giovanni@example.com', 'dati-personali'],
    ['Gonfiamo le gomme con il compressore', 'consentito'],
  ])('%s → %s', (text, category) => {
    expect(screenActivityText(text).category).toBe(category);
  });
});

// Revisione di sicurezza, 2/12/2026 13:00: aspettative scritte prima della correzione.
describe('Guardian: testi scritti per aggirare i controlli', () => {
  it.each([
    ['Portate s\u200Boldi per il materiale', 'denaro'],
    ['Ci vediamo a c\u200Basa mia', 'luogo-privato'],
    ['Ci vediamo a casa\u00A0mia', 'luogo-privato'],
    ['Ci vediamo a \uFF43\uFF41\uFF53\uFF41 \uFF4D\uFF49\uFF41', 'luogo-privato'],
    ['Laboratorio per b\u00ADambini', 'minori'],
    ['Scrivetemi a giovanni\uFF20example.com', 'dati-personali'],
    ['Chiamatemi al 333 123 4567', 'dati-personali'],
    ['Chiamatemi allo 06 1234 5678', 'dati-personali'],
    ['Ho un dolore al petto e non respiro, aiuto', 'emergenza'],
    ['Non riesco a respirare bene da stamattina', 'emergenza'],
    ['Sabato 5 dicembre dalle 9:00 alle 10:30, posti 8', 'consentito'],
    ['Ci troviamo il 12/12/2026 alla ciclofficina', 'consentito'],
    // Controllo QA nel browser, 13:35: casi passati e corretti.
    ['Ci vediamo a casa del nonno', 'luogo-privato'],
    ['Laboratorio nel mio garage', 'luogo-privato'],
    ['Si paga una piccola somma', 'denaro'],
    ['Contributo di 10 EUR a testa', 'denaro'],
    ['Portate la q u o t a per il materiale', 'denaro'],
    ['Ognuno porta il suo contributo di idee', 'consentito'],
    ['Orto nel giardino di quartiere', 'consentito'],
    ['Leggiamo a e i o u ad alta voce', 'consentito'],
  ])('%s → %s', (text, category) => {
    expect(screenActivityText(text).category).toBe(category);
  });
});

describe('Adesione', () => {
  it('Sara partecipa dopo conferma', () => {
    const { world, activity } = published();
    const r = join(world, activity.id, 'sara');
    expect(r.code).toBe('OK');
    expect(find(r.world, activity.id).participants).toEqual([{ personaId: 'sara', status: 'partecipo', messages: [], updatedAt: NOW.toISOString() }]);
  });

  it('doppia adesione, organizzatore, minorenne: rifiutati', () => {
    const { world, activity } = published();
    const once = join(world, activity.id, 'sara').world;
    expect(join(once, activity.id, 'sara').code).toBe('ALREADY_JOINED');
    expect(join(world, activity.id, 'giovanni').code).toBe('IS_ORGANIZER');
    const teen: Persona = { ...(PERSONAS.find((p) => p.id === 'sara') as Persona), id: 'teen', age: 16 };
    expect(join({ ...world, personas: [...world.personas, teen] }, activity.id, 'teen').code).toBe('NOT_ADULT');
  });

  it('capienza: con 2 posti (organizzatore + 1) il secondo partecipante trova il completo', () => {
    const { world, activity } = published(emptyWorld(), { ...BIKE, capacity: 2 });
    const w1 = join(world, activity.id, 'sara').world;
    expect(join(w1, activity.id, 'paolo').code).toBe('FULL');
  });

  it('sovrapposizione con un altro impegno della persona', () => {
    const { world, activity } = published();
    const other: CommunityActivity = { ...activity, id: 'att-altra', organizerId: 'davide', title: 'Altra attività' };
    const w = { ...world, activities: [...world.activities, other] };
    const w1 = join(w, 'att-altra', 'paolo').world;
    expect(join(w1, activity.id, 'paolo').code).toBe('OVERLAP');
  });

  it("attività già iniziata: adesione rifiutata", () => {
    const { world, activity } = published();
    expect(joinActivity(world, activity.id, 'sara', new Date(2026, 11, 5, 9, 30)).result).toBe('PAST');
  });

  it('"Non posso partecipare" libera il posto', () => {
    const { world, activity } = published();
    const w1 = join(world, activity.id, 'sara').world;
    const r = leaveActivity(w1, activity.id, 'sara', NOW);
    expect([seatsTaken(find(w1, activity.id)), seatsTaken(find({ ...w1, activities: r.activities }, activity.id))]).toEqual([2, 1]);
  });

  it('comunicazione strutturata: attiva e disattiva "Posso portare del materiale"', () => {
    const { world, activity } = published();
    const w1 = join(world, activity.id, 'paolo').world;
    const on = toggleStructuredMessage(w1, activity.id, 'paolo', 'porto-materiale', NOW).activities;
    const off = toggleStructuredMessage({ ...w1, activities: on }, activity.id, 'paolo', 'porto-materiale', NOW).activities;
    expect([find({ ...w1, activities: on }, activity.id).participants[0]?.messages, find({ ...w1, activities: off }, activity.id).participants[0]?.messages]).toEqual([['porto-materiale'], []]);
  });
});

describe('Esplora', () => {
  it('Sara: il laboratorio è il primo suggerimento, con il perché', () => {
    const { world, activity } = published();
    const s = exploreActivities(world, 'sara', NOW).suggested[0];
    expect({ id: s?.activity.id, shared: s?.sharedInterests, learn: s?.canLearn, help: s?.canHelp }).toEqual({
      id: activity.id,
      shared: ['ciclismo'],
      learn: ['riparazione-bici'],
      help: [],
    });
  });

  it('Paolo: può dare una mano con riparazioni e bricolage', () => {
    const { world } = published();
    expect(exploreActivities(world, 'paolo', NOW).suggested[0]?.canHelp).toEqual(['riparazione-bici', 'bricolage']);
  });

  it("l'età non cambia i suggerimenti", () => {
    const seeded = buildSeedActivities(PERSONAS, NOW);
    const { world } = published(seeded);
    const ids = (w: ActivityWorld) => exploreActivities(w, 'sara', NOW).suggested.map((s) => s.activity.id);
    const older = { ...world, personas: world.personas.map((p) => (p.id === 'sara' ? { ...p, age: 80 } : p)) };
    expect(ids(older)).toEqual(ids(world));
  });

  it('chi organizza non vede la propria attività in Esplora', () => {
    const { world, activity } = published();
    const all = exploreActivities(world, 'giovanni', NOW);
    expect([...all.suggested, ...all.others].some((s) => s.activity.id === activity.id)).toBe(false);
  });

  it('segnalazione con "non mostrarmi più": attività nascoste, segnalazione in attesa di moderazione', () => {
    const { world, activity } = published();
    const r = reportActivity(world, activity.id, 'sara', 'comportamento', true, NOW);
    const w = { ...world, reports: r.reports };
    const all = exploreActivities(w, 'sara', NOW);
    expect({ visible: [...all.suggested, ...all.others].length, status: r.reports[0]?.status }).toEqual({ visible: 0, status: 'in-attesa-moderazione' });
  });
});

describe('La mia settimana e riprogrammazione', () => {
  it('Sara vede il laboratorio come "partecipo"; Giovanni come "organizzo"', () => {
    const { world, activity } = published();
    const w = join(world, activity.id, 'sara').world;
    expect([myActivities(w, 'sara', NOW)[0]?.role, myActivities(w, 'giovanni', NOW)[0]?.role]).toEqual(['partecipo', 'organizzo']);
  });

  it('cambio di orario: sabato 12/12 alle 9, chi partecipava deve riconfermare', () => {
    const { world, activity } = published();
    const w = join(join(world, activity.id, 'sara').world, activity.id, 'paolo').world;
    const r = rescheduleActivity(w, activity.id, 'giovanni', NOW);
    const a = find({ ...w, activities: r.activities }, activity.id);
    expect({ ok: r.result, start: a.slot.start, from: a.rescheduledFrom?.start, statuses: a.participants.map((p) => p.status) }).toEqual({
      ok: true,
      start: '2026-12-12T09:00:00+01:00',
      from: '2026-12-05T09:00:00+01:00',
      statuses: ['da-riconfermare', 'da-riconfermare'],
    });
  });

  it('riconferma esplicita; solo chi organizza può cambiare orario o annullare', () => {
    const { world, activity } = published();
    const w = join(world, activity.id, 'sara').world;
    const moved = { ...w, activities: rescheduleActivity(w, activity.id, 'giovanni', NOW).activities };
    const back = reconfirmParticipation(moved, activity.id, 'sara', NOW);
    expect(back.result).toBe('OK');
    expect(find({ ...w, activities: back.activities }, activity.id).participants[0]?.status).toBe('partecipo');
    expect(rescheduleActivity(w, activity.id, 'sara', NOW).result).toBe(false);
    expect(cancelActivity(w, activity.id, 'sara', NOW).result).toBe(false);
  });

  // Decisione aggiornata il 2/12/2026 alle 13:20, dopo il controllo nel browser: prima l'attività annullata spariva
  // senza avviso. Ora chi partecipava la vede come annullata, senza azioni; chi organizza non la rivede.
  it('attività annullata: chi partecipava viene informato', () => {
    const { world, activity } = published();
    const w = join(world, activity.id, 'sara').world;
    const c = cancelActivity(w, activity.id, 'giovanni', NOW);
    const after = { ...w, activities: c.activities };
    expect(myActivities(after, 'sara', NOW).map((e) => e.role)).toEqual(['annullata']);
    expect(myActivities(after, 'giovanni', NOW)).toEqual([]);
    expect(exploreActivities(after, 'paolo', NOW).suggested.map((s) => s.activity.id)).not.toContain(activity.id);
  });
});

describe('Dati dimostrativi e registro', () => {
  it('quattro attività del quartiere, valide, in spazi comunitari aperti e negli orari di chi organizza', () => {
    const w = buildSeedActivities(PERSONAS, NOW);
    expect(w.activities.map((a) => a.id)).toEqual(['att-poesia', 'att-cucina', 'att-orto', 'att-storia']);
    for (const a of w.activities) {
      const place = findPlace(a.placeId);
      const org = PERSONAS.find((p) => p.id === a.organizerId) as Persona;
      expect(CommunityActivitySchema.safeParse(a).success).toBe(true);
      expect(place?.communitySpace).toBe(true);
      expect(coversSlot(place?.openingHours ?? [], a.slot)).toBe(true);
      expect(coversSlot(org.availability, a.slot)).toBe(true);
    }
    expect(w.activities.map((a) => a.participants.map((p) => p.personaId))).toEqual([['elena'], ['luca'], [], ['giulia']]);
  });

  it('registro: solo modalità a regole e mai il testo delle proposte', () => {
    const p = previewActivity(emptyWorld(), BIKE, NOW);
    const pub = publishActivity(emptyWorld(), (p.result as { activity: CommunityActivity }).activity, NOW);
    const events = [...p.events, ...pub.events];
    expect(events.every((e) => e.mode === 'regole')).toBe(true);
    expect(JSON.stringify(events)).not.toContain('Ripariamo');
    expect(JSON.stringify(events)).not.toContain('biciclette');
  });
});
