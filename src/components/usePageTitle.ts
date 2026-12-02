import { useEffect } from 'react';

/** Titolo della scheda del browser per ogni pagina (WCAG 2.4.2). */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} — SaluteComune`;
  }, [title]);
}
