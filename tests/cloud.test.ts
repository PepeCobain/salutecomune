/**
 * La demo del browser resta legata a un solo account (correzione dopo la revisione di sicurezza del 2/12/2026, 14:30).
 * Rischio coperto: su un browser condiviso, la demo di un account non deve finire nella copia cloud di un altro
 * né restare visibile dopo l'uscita. Aspettative scritte prima di eseguire i test.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LOCAL_OWNER_KEY,
  belongsToAnotherAccount,
  clearLocalOwner,
  readLocalOwner,
  writeLocalOwner,
} from '../src/services/cloud';

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('demo del browser legata a un account', () => {
  it('riconosce la demo di un altro account', () => {
    expect(belongsToAnotherAccount(null, 'user_b')).toBe(false); // demo senza account: chi accede chiede di salvarla
    expect(belongsToAnotherAccount('user_b', 'user_b')).toBe(false);
    expect(belongsToAnotherAccount('user_a', 'user_b')).toBe(true);
  });

  it('salva, legge e cancella solo il codice anonimo dell’account', () => {
    const storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    expect(readLocalOwner()).toBeNull();
    writeLocalOwner('user_a');
    expect(storage.getItem(LOCAL_OWNER_KEY)).toBe('user_a');
    expect(storage.length).toBe(1);
    expect(readLocalOwner()).toBe('user_a');
    clearLocalOwner();
    expect(readLocalOwner()).toBeNull();
  });

  it('senza localStorage non si blocca', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(readLocalOwner()).toBeNull();
    expect(() => writeLocalOwner('user_a')).not.toThrow();
    expect(() => clearLocalOwner()).not.toThrow();
  });

  it('la sincronizzazione azzera la demo all’uscita e prima di usare la demo di un altro account', () => {
    const src = readFileSync(join('src', 'components', 'CloudAccount.tsx'), 'utf8');
    const signedOut = src.slice(src.indexOf('if (!isSignedIn || !userId)'), src.indexOf('if (!cloudEnabled) return;'));
    // Uscita: demo locale all'inizio, poi il legame con l'account sparisce.
    expect(signedOut).toMatch(/resetData\(\)/);
    expect(signedOut.indexOf('resetData()')).toBeLessThan(signedOut.indexOf('clearLocalOwner()'));
    // Accesso: controllo sull'account precedente prima di leggere o salvare.
    const check = src.indexOf('belongsToAnotherAccount(readLocalOwner(), account)');
    expect(check).toBeGreaterThan(-1);
    expect(check).toBeLessThan(src.indexOf('await loadSnapshot(c)'));
    expect(check).toBeLessThan(src.indexOf('await save()'));
    // Salvataggi automatici solo dopo il primo caricamento e solo per l'account ancora attivo.
    expect(src).toMatch(/if \(!active \|\| !loaded\) return;/);
    expect(src).toMatch(/active = false;\s*window\.clearTimeout\(timer\);\s*unsubscribe\(\);/);
  });
});
