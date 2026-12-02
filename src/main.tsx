import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { applyTextSize, loadTextSize } from './services/textSize';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Elemento #root mancante');

function render(container: HTMLElement) {
  createRoot(container).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
}

// La dimensione del testo scelta va applicata prima del primo render, per evitare un salto visivo.
void loadTextSize()
  .then(applyTextSize)
  .finally(() => render(root));
