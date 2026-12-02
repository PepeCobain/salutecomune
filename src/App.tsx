import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { PublicShell } from './components/PublicShell';
import { AccessPage } from './pages/AccessPage';
import { AccessibilityPage } from './pages/AccessibilityPage';
import { ExplorePage } from './pages/ExplorePage';
import { LandingPage } from './pages/LandingPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { PlacesPage } from './pages/PlacesPage';
import { PortalHome } from './pages/PortalHome';
import { ProjectPage } from './pages/ProjectPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProposePage } from './pages/ProposePage';
import { ServicesPage } from './pages/ServicesPage';
import { TransparencyPage } from './pages/TransparencyPage';
import { WeekPage } from './pages/WeekPage';
import { useDemo } from './stores/demo';

function RequirePersona({ children }: { children: React.ReactNode }) {
  const current = useDemo((s) => s.currentPersonaId);
  if (!current) return <Navigate to="/accesso" replace />;
  return <>{children}</>;
}

/** A ogni cambio di pagina si riparte dall'inizio della pagina. */
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  const ready = useDemo((s) => s.ready);
  const init = useDemo((s) => s.init);

  useEffect(() => {
    void init();
  }, [init]);

  if (!ready) {
    return (
      // Stesso aspetto della schermata statica di index.html: nessun salto visivo durante il caricamento.
      <div role="status" className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center text-[#103b42]">
        <img src="/favicon.svg" alt="" width={72} height={72} />
        <p className="text-2xl font-bold">SaluteComune</p>
        <p className="text-lg">Caricamento della demo…</p>
      </div>
    );
  }

  return (
    <>
      <ScrollToTop />
      <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/accesso" element={<AccessPage />} />
      <Route path="/benvenuto" element={<OnboardingPage />} />
      <Route
        path="/accessibilita"
        element={
          <PublicShell>
            <AccessibilityPage />
          </PublicShell>
        }
      />
      <Route
        path="/progetto"
        element={
          <PublicShell>
            <ProjectPage />
          </PublicShell>
        }
      />
      <Route
        path="/portale"
        element={
          <RequirePersona>
            <AppShell />
          </RequirePersona>
        }
      >
        <Route index element={<PortalHome />} />
        <Route path="esplora" element={<ExplorePage />} />
        <Route path="proponi" element={<ProposePage />} />
        <Route path="settimana" element={<WeekPage />} />
        <Route path="interessi" element={<ProfilePage />} />
        <Route path="rete" element={<Navigate to="/portale/esplora" replace />} />
        <Route path="agenda" element={<Navigate to="/portale/settimana" replace />} />
        <Route path="profilo" element={<Navigate to="/portale/interessi" replace />} />
        <Route path="servizi" element={<ServicesPage />} />
        <Route path="luoghi" element={<PlacesPage />} />
        <Route path="come-funziona" element={<TransparencyPage />} />
        <Route path="trasparenza" element={<Navigate to="/portale/come-funziona" replace />} />
        <Route path="accessibilita" element={<AccessibilityPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
