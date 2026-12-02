import { ClerkProvider } from '@clerk/react';
import { itIT } from '@clerk/localizations';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { z } from 'zod';
import App from './App';
import { CloudSync } from './components/CloudAccount';
import { CLERK_PUBLISHABLE_KEY } from './services/cloud';
import { applyTextSize, loadTextSize } from './services/textSize';
import './styles.css';

// Niente compilazione dinamica degli schemi: è compatibile con la Content Security Policy senza 'unsafe-eval'.
z.config({ jitless: true });

const root = document.getElementById('root');
if (!root) throw new Error('Elemento #root mancante');

function render(container: HTMLElement) {
  const app = (
    <BrowserRouter>
      <App />
    </BrowserRouter>
  );
  createRoot(container).render(
    <StrictMode>
      {CLERK_PUBLISHABLE_KEY ? (
        // L'accesso è facoltativo: senza chiave di Clerk la demo funziona solo nel browser.
        <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} localization={itIT} afterSignOutUrl="/portale" telemetry={false}>
          {app}
          <CloudSync />
        </ClerkProvider>
      ) : (
        app
      )}
    </StrictMode>,
  );
}

// La dimensione del testo scelta va applicata prima del primo render, per evitare un salto visivo.
void loadTextSize()
  .then(applyTextSize)
  .finally(() => render(root));
