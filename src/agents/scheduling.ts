import type { Persona, Slot, WeeklyWindow } from '../types/contracts';
import { slotsOverlap, toIsoWithOffset } from './time';

export const ACTIVITY_MINUTES = 90;
const MIN_OVERLAP_HOURS = 2;
const HORIZON_DAYS = 21;
/** Festività nazionali a data fissa (mese-giorno): niente proposte in quei giorni. */
const HOLIDAYS = new Set(['1-1', '1-6', '4-25', '5-1', '6-2', '8-15', '11-1', '12-8', '12-25', '12-26']);

/** Domenica di Pasqua (calendario gregoriano, algoritmo di Meeus/Jones/Butcher). */
export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/** Festività nazionali: date fisse più Pasqua e lunedì dell'Angelo. */
export function isHoliday(day: Date): boolean {
  if (HOLIDAYS.has(`${day.getMonth() + 1}-${day.getDate()}`)) return true;
  const easter = easterSunday(day.getFullYear());
  const sameDay = (x: Date) => x.getMonth() === day.getMonth() && x.getDate() === day.getDate();
  return sameDay(easter) || sameDay(new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() + 1));
}

/**
 * Scheduling module: algoritmo deterministico.
 * Cerca, a partire dal giorno dopo `from`, le fasce settimanali in comune ai due partecipanti,
 * evitando sovrapposizioni con gli impegni già confermati di entrambi.
 */
export function findCommonSlots(
  a: Persona,
  b: Persona,
  busy: Slot[],
  from: Date,
  count = 3,
): Slot[] {
  const result: Slot[] = [];
  for (let offset = 1; offset <= HORIZON_DAYS && result.length < count; offset++) {
    const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset);
    if (isHoliday(day)) continue;
    const weekday = day.getDay();
    for (const wa of a.availability.filter((w) => w.weekday === weekday)) {
      for (const wb of b.availability.filter((w) => w.weekday === weekday)) {
        const startHour = Math.max(wa.startHour, wb.startHour);
        const endHour = Math.min(wa.endHour, wb.endHour);
        if (endHour - startHour < MIN_OVERLAP_HOURS) continue;
        const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), startHour, 0, 0);
        const end = new Date(start.getTime() + ACTIVITY_MINUTES * 60_000);
        const slot: Slot = {
          start: toIsoWithOffset(start),
          end: toIsoWithOffset(end),
          timezone: 'Europe/Rome',
        };
        if (busy.some((b2) => slotsOverlap(b2, slot))) continue;
        if (result.some((r) => r.start === slot.start)) continue;
        result.push(slot);
        if (result.length >= count) break;
      }
      if (result.length >= count) break;
    }
  }
  return result;
}

type Interval = [number, number];

function intersectIntervals(a: Interval[], b: Interval[]): Interval[] {
  const out: Interval[] = [];
  for (const [as, ae] of a) {
    for (const [bs, be] of b) {
      const s = Math.max(as, bs);
      const e = Math.min(ae, be);
      if (e > s) out.push([s, e]);
    }
  }
  return out;
}

/**
 * Orari comuni a un gruppo: ogni elemento di `windowLists` è la disponibilità di una persona
 * o l'orario di apertura di uno spazio. Stesse regole di findCommonSlots (2 ore in comune,
 * 90 minuti di attività, festività escluse, nessuna sovrapposizione con `busy`).
 */
export function findGroupSlots(windowLists: WeeklyWindow[][], busy: Slot[], from: Date, count = 3): Slot[] {
  const result: Slot[] = [];
  if (windowLists.length === 0) return result;
  for (let offset = 1; offset <= HORIZON_DAYS && result.length < count; offset++) {
    const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset);
    if (isHoliday(day)) continue;
    const weekday = day.getDay();
    let common: Interval[] = [[0, 24]];
    for (const list of windowLists) {
      common = intersectIntervals(
        common,
        list.filter((w) => w.weekday === weekday).map((w): Interval => [w.startHour, w.endHour]),
      );
      if (common.length === 0) break;
    }
    for (const [startHour, endHour] of common.sort((x, y) => x[0] - y[0])) {
      if (endHour - startHour < MIN_OVERLAP_HOURS) continue;
      const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), startHour, 0, 0);
      const end = new Date(start.getTime() + ACTIVITY_MINUTES * 60_000);
      const slot: Slot = { start: toIsoWithOffset(start), end: toIsoWithOffset(end), timezone: 'Europe/Rome' };
      if (busy.some((b) => slotsOverlap(b, slot))) continue;
      result.push(slot);
      if (result.length >= count) break;
    }
  }
  return result;
}

/** Vero se la fascia rientra per intero in una delle finestre settimanali. */
export function coversSlot(windows: WeeklyWindow[], slot: Slot): boolean {
  const s = new Date(slot.start);
  const e = new Date(slot.end);
  const sh = s.getHours() + s.getMinutes() / 60;
  const eh = e.getHours() + e.getMinutes() / 60;
  return windows.some((w) => w.weekday === s.getDay() && sh >= w.startHour && eh <= w.endHour);
}
