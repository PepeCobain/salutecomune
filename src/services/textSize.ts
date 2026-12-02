import { db } from './db';

/**
 * Opzione "Testo più grande": una sola interfaccia per tutte le età, con il testo ingrandibile su richiesta.
 * La scelta resta nel browser (IndexedDB, tabella prefs) sotto la chiave 'textSize'.
 * Nota: "Ricomincia da capo" (resetDemo) svuota tutte le prefs, quindi riporta il testo alla dimensione normale.
 */
export type TextSize = 'normale' | 'grande';

export const TEXT_SIZE_KEY = 'textSize';
const LARGE_CLASS = 'testo-grande';

/** Applica la dimensione su <html>: tutte le misure in rem si adeguano. */
export function applyTextSize(size: TextSize): void {
  document.documentElement.classList.toggle(LARGE_CLASS, size === 'grande');
}

/** Dimensione attualmente applicata (letta dalla classe su <html>). */
export function currentTextSize(): TextSize {
  return document.documentElement.classList.contains(LARGE_CLASS) ? 'grande' : 'normale';
}

/** Legge la preferenza salvata. In caso di errore o attesa troppo lunga usa la dimensione normale. */
export async function loadTextSize(timeoutMs = 800): Promise<TextSize> {
  const read = db.prefs
    .get(TEXT_SIZE_KEY)
    .then((rec): TextSize => (rec?.value === 'grande' ? 'grande' : 'normale'))
    .catch((): TextSize => 'normale');
  const fallback = new Promise<TextSize>((resolve) => setTimeout(() => resolve('normale'), timeoutMs));
  return Promise.race([read, fallback]);
}

/** Applica subito la scelta e la salva sul dispositivo. */
export async function saveTextSize(size: TextSize): Promise<void> {
  applyTextSize(size);
  await db.prefs.put({ key: TEXT_SIZE_KEY, value: size });
}
