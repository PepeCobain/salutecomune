import { SignInButton, SignOutButton, useAuth, useClerk } from '@clerk/react';
import { Cloud, CloudOff, LogOut, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import {
  authEnabled,
  belongsToAnotherAccount,
  clearLocalOwner,
  cloudEnabled,
  createCloudClient,
  deleteSnapshot,
  loadSnapshot,
  readLocalOwner,
  saveSnapshot,
  toSnapshot,
  writeLocalOwner,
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
 *
 * Regole che legano la demo del browser a un solo account:
 * - se la demo nel browser è di un altro account, riparte da capo prima di qualunque lettura o salvataggio;
 * - all'accesso: se l'account ha una copia valida nel cloud la carica, altrimenti salva quella del browser
 *   (chi preme "Accedi per salvare" chiede proprio questo);
 * - i salvataggi automatici partono solo dopo il primo caricamento, con un breve ritardo;
 * - uscendo dall'account (o se la sessione è scaduta) la demo del browser riparte da capo, così chi usa
 *   il browser dopo non vede né salva i dati dell'account precedente;
 * - ogni operazione in corso di un account viene ignorata appena l'account cambia.
 */
export function CloudSync() {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const ready = useDemo((s) => s.ready);
  const status = useCloudStatus((s) => s.set);
  const token = useRef(getToken);
  const deleted = useRef(false);

  useEffect(() => {
    token.current = getToken;
  }, [getToken]);

  useEffect(() => {
    if (!isLoaded || !ready) return;

    if (!isSignedIn || !userId) {
      status({ state: cloudEnabled ? 'disconnesso' : 'spento', savedAt: null, remove: null });
      if (readLocalOwner() === null) return;
      let active = true;
      void useDemo
        .getState()
        .resetData()
        .then(() => {
          clearLocalOwner();
          if (!active) return;
          status({
            notice: deleted.current
              ? 'I tuoi dati sono stati cancellati dal cloud. In questo browser la demo riparte da capo.'
              : 'Sei uscito dall’account. In questo browser la demo riparte da capo.',
          });
          deleted.current = false;
        })
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }

    if (!cloudEnabled) return;
    // La libreria di Supabase si scarica solo ora, dopo l'accesso.
    const clientReady = createCloudClient(() => token.current());
    clientReady.catch(() => undefined); // l'errore viene gestito da chi usa il client
    const client = async () => {
      const c = await clientReady;
      if (!c) throw new Error('CLOUD_CLIENT');
      return c;
    };

    const account = userId;
    let active = true;
    let loaded = false;
    let timer: number | undefined;

    const save = async (): Promise<void> => {
      if (!active) return;
      status({ state: 'salvataggio' });
      try {
        await saveSnapshot(await client(), account, toSnapshot(useDemo.getState()));
        if (active) status({ state: 'salvato', savedAt: time() });
      } catch {
        if (active) status({ state: 'errore', notice: 'Salvataggio nel cloud non riuscito. I dati restano in questo browser.' });
      }
    };

    status({
      remove: async () => {
        window.clearTimeout(timer);
        const wasLoaded = loaded;
        loaded = false; // nessun salvataggio automatico deve ricreare la riga appena cancellata
        try {
          await deleteSnapshot(await client(), account);
          deleted.current = true;
          status({ state: 'disconnesso', savedAt: null, notice: 'I tuoi dati sono stati cancellati dal cloud.' });
          return true;
        } catch {
          loaded = wasLoaded;
          status({ state: 'errore', notice: 'Cancellazione non riuscita. Riprova tra poco.' });
          return false;
        }
      },
    });

    void (async () => {
      status({ state: 'caricamento', notice: null });
      try {
        if (belongsToAnotherAccount(readLocalOwner(), account)) await useDemo.getState().resetData();
        if (!active) return;
        writeLocalOwner(account);
        const c = await client();
        if (!active) return;
        const found = await loadSnapshot(c);
        if (!active) return;
        if (found.kind === 'ok') {
          await useDemo.getState().restoreSnapshot(found.snapshot);
          if (!active) return;
          status({ state: 'salvato', savedAt: time(), notice: 'Demo caricata dal tuo account.' });
        } else {
          await save();
          if (active && found.kind === 'non-valido') status({ notice: 'La copia nel cloud non era valida ed è stata sostituita.' });
        }
        loaded = true;
      } catch {
        if (active) status({ state: 'errore', notice: 'Cloud non raggiungibile. La demo continua in questo browser.' });
      }
    })();

    const unsubscribe = useDemo.subscribe((s, prev) => {
      if (!active || !loaded) return;
      if (s.personas === prev.personas && s.activities === prev.activities && s.reports === prev.reports && s.events === prev.events) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void save(), 1500);
    });

    return () => {
      active = false;
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [isLoaded, isSignedIn, userId, ready, status]);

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
