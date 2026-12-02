import { useEffect, useState } from 'react';
import { fetchSemanticStatus } from '../services/semantic';

type Status = Awaited<ReturnType<typeof fetchSemanticStatus>>;

/** Stato reale dell'AI cloud in questa versione, letto dalla funzione server (GET /api/semantic). */
export function useSemanticStatus(): Status | null {
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => {
    let alive = true;
    void fetchSemanticStatus().then((s) => {
      if (alive) setStatus(s);
    });
    return () => {
      alive = false;
    };
  }, []);
  return status;
}

export function AiStatusLine() {
  const status = useSemanticStatus();
  return (
    <p role="status" className="mt-1 font-semibold">
      {status === null
        ? 'Stato in questa versione: verifica in corso…'
        : status.available
          ? `Stato in questa versione: attiva${status.provider ? `, fornitore ${status.provider}` : ''}${status.model ? `, modello ${status.model}` : ''}.`
          : 'Stato in questa versione: non attiva. Gli interessi vengono riconosciuti solo con le regole.'}
    </p>
  );
}
