import { SignInButton, SignOutButton, useAuth, useClerk } from '@clerk/react';
import { Cloud, CloudOff, LogOut, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import {
  authEnabled,
  cloudEnabled,
  createCloudClient,
  type CloudClient,
  deleteSnapshot,
  loadSnapshot,
  saveSnapshot,
  toSnapshot,
} from '../services/cloud';
import { useDemo } from '../stores/demo';

type CloudState = 'spento' | 'disconnesso' | 'caricamento' | 'salvataggio' | 'salvato' | 'errore';

interface CloudStatus {
  state: CloudState;
  savedAt: string | null;
  notice: string | null;
  remove: (() => Promise<boolean>) | null;
  set: (patch: Partial<Omit<CloudStatus, 'set'>>) => void;
}

export const useCloudStatus = create<CloudStatus>((set) => ({
  state: cloudEnabled ? 'disconnesso' : 'spento',
  savedAt: null,
  notice: null,
  remove: null,
  set: (patch) => set(patch),
}));

const time = () => new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

/**
 * Sincronizzazione senza interfaccia, montata dentro ClerkProvider.
 * All'accesso: se l'account ha una copia valida nel cloud la carica, altrimenti salva quella del browser.
 * Poi salva dopo ogni modifica (con un breve ritardo). Uscendo dall'account si ferma.
 */
export function CloudSync() {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const ready = useDemo((s) => s.ready);
  const status = useCloudStatus((s) => s.set);
  const client = useRef<CloudClient | null>(null);
  const user = useRef<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const save = async (): Promise<void> => {
      const c = client.current;
      const u = user.current;
      if (!c || !u) return;
      status({ state: 'salvataggio' });
      try {
        await saveSnapshot(c, u, toSnapshot(useDemo.getState()));
        status({ state: 'salvato', savedAt: time() });
      } catch {
        status({ state: 'errore', notice: 'Salvataggio nel cloud non riuscito. I dati restano in questo browser.' });
      }
    };

    if (!isLoaded) return;
    if (!isSignedIn || !userId) {
      client.current = null;
      user.current = null;
      status({ state: cloudEnabled ? 'disconnesso' : 'spento', savedAt: null, remove: null });
      return;
    }
    if (!cloudEnabled || !ready || user.current === userId) return;

    const c = createCloudClient(() => getToken());
    if (!c) return;
    client.current = c;
    user.current = userId;
    status({
      remove: async () => {
        window.clearTimeout(timer.current);
        try {
          await deleteSnapshot(c, userId);
          client.current = null;
          user.current = null;
          status({ state: 'disconnesso', savedAt: null, notice: 'I tuoi dati sono stati cancellati dal cloud.' });
          return true;
        } catch {
          status({ state: 'errore', notice: 'Cancellazione non riuscita. Riprova tra poco.' });
          return false;
        }
      },
    });

    void (async () => {
      status({ state: 'caricamento', notice: null });
      try {
        const found = await loadSnapshot(c);
        if (found.kind === 'ok') {
          await useDemo.getState().restoreSnapshot(found.snapshot);
          status({ state: 'salvato', savedAt: time(), notice: 'Demo caricata dal tuo account.' });
        } else {
          await save();
          if (found.kind === 'non-valido') status({ notice: 'La copia nel cloud non era valida ed è stata sostituita.' });
        }
      } catch {
        status({ state: 'errore', notice: 'Cloud non raggiungibile. La demo continua in questo browser.' });
      }
    })();

    return useDemo.subscribe((s, prev) => {
      if (!user.current) return;
      if (s.personas === prev.personas && s.activities === prev.activities && s.reports === prev.reports && s.events === prev.events) return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void save(), 1500);
    });
  }, [isLoaded, isSignedIn, userId, ready, getToken, status]);

  return null;
}

const buttonClass =
  'inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-bordo-forte px-3 font-semibold hover:bg-sfondo';

function statusText(state: CloudState, savedAt: string | null): string {
  switch (state) {
    case 'caricamento':
      return 'Collegamento al cloud…';
    case 'salvataggio':
      return 'Salvataggio nel cloud…';
    case 'salvato':
      return savedAt ? `Salvato nel cloud alle ${savedAt}` : 'Salvato nel cloud';
    case 'errore':
      return 'Cloud non disponibile';
    default:
      return cloudEnabled ? 'Accesso attivo' : 'Accesso attivo, cloud non configurato';
  }
}

/** Accesso facoltativo e stato del cloud, nell'intestazione del portale. */
function CloudAccountPanel() {
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const { state, savedAt, notice, remove } = useCloudStatus();
  const [confirming, setConfirming] = useState(false);

  if (!isLoaded) return null;

  if (!isSignedIn) {
    return (
      <div className="flex flex-col items-end gap-1">
        <SignInButton mode="modal">
          <button type="button" className={buttonClass}>
            <Cloud aria-hidden size={20} />
            <span>Accedi per salvare (facoltativo)</span>
          </button>
        </SignInButton>
        {notice && (
          <p role="status" className="text-sm text-muted">
            {notice}
          </p>
        )}
      </div>
    );
  }

  return (
    <details className="relative">
      <summary className={`${buttonClass} cursor-pointer list-none`}>
        {state === 'errore' ? <CloudOff aria-hidden size={20} /> : <Cloud aria-hidden size={20} />}
        <span role="status">{statusText(state, savedAt)}</span>
      </summary>
      <div className="absolute right-0 z-50 mt-2 w-[min(22rem,90vw)] rounded-2xl border-2 border-bordo-forte bg-superficie p-4 shadow-lg">
        <p>
          Nel cloud salviamo solo i dati di questa demo, legati a un codice anonimo del tuo account. Email e nome restano al
          servizio di accesso (Clerk) e non entrano nel database.
        </p>
        {notice && <p className="mt-2 text-sm text-muted">{notice}</p>}
        <div className="mt-3 flex flex-col gap-2">
          {cloudEnabled && remove && !confirming && (
            <button type="button" className={buttonClass} onClick={() => setConfirming(true)}>
              <Trash2 aria-hidden size={20} />
              <span>Cancella i miei dati dal cloud</span>
            </button>
          )}
          {confirming && remove && (
            <div className="rounded-xl border-2 border-danger p-3">
              <p className="font-semibold">Vuoi cancellare la copia nel cloud? Poi esci dall’account.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  className={buttonClass}
                  onClick={() =>
                    void remove().then((ok) => {
                      setConfirming(false);
                      if (ok) void signOut();
                    })
                  }
                >
                  Sì, cancella
                </button>
                <button type="button" className={buttonClass} onClick={() => setConfirming(false)}>
                  No
                </button>
              </div>
            </div>
          )}
          <SignOutButton>
            <button type="button" className={buttonClass}>
              <LogOut aria-hidden size={20} />
              <span>Esci dall’account</span>
            </button>
          </SignOutButton>
        </div>
      </div>
    </details>
  );
}

export function CloudAccount() {
  return authEnabled ? <CloudAccountPanel /> : null;
}
