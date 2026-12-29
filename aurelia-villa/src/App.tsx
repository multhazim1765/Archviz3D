import React, { lazy, Suspense, useEffect, useState } from 'react';
import { TopBanners } from './components/TopBanners';
import { Viewport3D } from './viewer/Viewport3D';
import { ControlPanel } from './components/ControlPanel';
import { FloatingControls } from './components/FloatingControls';
import { MobileJoystick } from './components/MobileJoystick';
import { HelpDialog } from './components/HelpDialog';
import { ProjectGallery } from './pages/ProjectGallery';
import { LoginPage } from './pages/LoginPage';
import { ActivatePage } from './pages/ActivatePage';
import { DashboardPage } from './pages/DashboardPage';
import { AccessRequestPage } from './pages/AccessRequestPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { findProjectByPath } from './projects/projectRegistry';
import { useViewerStore } from './store/viewerStore';
import { AppUser, fetchCurrentUser } from './lib/authClient';

// Code-split restricted institutional viewer so its geometry isn't bundled on the public landing chunk
const TicketCounterViewer = lazy(() =>
  import('./projects/templeTicketCounter/TicketCounterViewer').then((m) => ({
    default: m.TicketCounterViewer,
  }))
);

// Code-split Phase 2 Interactive 2D CAD Viewer & Region Isolation workbench
const CadViewerPage = lazy(() =>
  import('./cad/CadViewerPage').then((m) => ({
    default: m.CadViewerPage,
  }))
);

// Code-split Phase 4 Parametric 3D Engine & Quality Gate workbench
const ParametricStudioPage = lazy(() =>
  import('./phase4/ParametricStudioPage').then((m) => ({
    default: m.ParametricStudioPage,
  }))
);

// Code-split Phase 5 Interactive 3D Walkthrough & Architectural Editor
const ParametricEditorPage = lazy(() =>
  import('./phase5/ParametricEditorPage').then((m) => ({
    default: m.ParametricEditorPage,
  }))
);

export const App: React.FC = () => {
  const helpDialogOpen = useViewerStore((s) => s.helpDialogOpen);
  const path = typeof window !== 'undefined' ? window.location.pathname.replace(/\/+$/, '') || '/' : '/';
  const activeProject = findProjectByPath(path);
  const isAurelia = activeProject?.slug === 'aurelia-villa';
  const isTicketCounter = activeProject?.slug === 'temple-ticket-counter';
  const isLogin = path === '/login';
  const isActivate = path === '/activate';
  const isDashboard = path === '/dashboard';
  const isAdmin = path === '/admin';
  const isRequestAccess = path === '/request-access';
  const isCadViewer = path === '/cad-viewer';
  const isParametric3D = path === '/parametric-3d';
  const isParametricEditor = path === '/parametric-editor';

  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AppUser | null>(null);
  const [ticketAccess, setTicketAccess] = useState<'checking' | 'allowed' | 'denied' | 'unauth'>('checking');
  const [loading, setLoading] = useState(true);

  // Fetch active server-verified session on load
  useEffect(() => {
    fetchCurrentUser()
      .then((u) => setUser(u))
      .finally(() => setAuthChecked(true));
  }, []);

  // Server-side authorization check for restricted institutional project
  useEffect(() => {
    if (!isTicketCounter || !authChecked) return;
    if (!user) {
      setTicketAccess('unauth');
      return;
    }
    fetch('/api/projects/temple-ticket-counter/check-access', {
      credentials: 'include',
      cache: 'no-store',
    })
      .then(async (res) => {
        if (res.status === 401) setTicketAccess('unauth');
        else if (res.ok) setTicketAccess('allowed');
        else setTicketAccess('denied');
      })
      .catch(() => setTicketAccess('denied'));
  }, [isTicketCounter, authChecked, user]);

  useEffect(() => {
    if (!isAurelia) return;
    const t = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(t);
  }, [isAurelia]);

  useEffect(() => {
    if (!isAurelia) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
      if (helpDialogOpen) return;
      const store = useViewerStore.getState();
      switch (e.key) {
        case '1': store.setViewMode('exterior'); break;
        case '2': store.setViewMode('dollhouse'); break;
        case '3': store.setViewMode('plan'); break;
        case '4': store.setViewMode('walkthrough'); break;
        case 'PageUp': e.preventDefault(); store.stepLevel(1); break;
        case 'PageDown': e.preventDefault(); store.stepLevel(-1); break;
        case 'l': case 'L': store.toggleLabels(); break;
        case 'f': case 'F': store.toggleFurniture(); break;
        case 'r': case 'R': store.toggleAutoRotate(); break;
        case 'h': case 'H': store.triggerCameraPreset('home'); break;
        case 'Escape': if (store.viewMode === 'walkthrough') store.setViewMode('exterior'); break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAurelia, helpDialogOpen]);

  // Public Login & Activation routes
  if (isLogin) return <LoginPage />;
  if (isActivate) return <ActivatePage />;

  // Phase 2 Interactive 2D CAD Viewer (localhost preview; Phase 6 gates per-user R2/TiDB workspaces)
  if (isCadViewer) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen w-full bg-[#0d1117] text-slate-300 flex items-center justify-center text-sm">
            Loading 2D CAD Viewer…
          </div>
        }
      >
        <CadViewerPage />
      </Suspense>
    );
  }

  // Phase 4 Parametric 3D Engine & Quality Gate Preview
  if (isParametric3D) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen w-full bg-[#0d1117] text-slate-300 flex items-center justify-center text-sm">
            Loading Parametric 3D Engine…
          </div>
        }
      >
        <ParametricStudioPage />
      </Suspense>
    );
  }

  // Phase 5 Interactive 3D Walkthrough & Architectural Editor
  if (isParametricEditor) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen w-full bg-[#0d1117] text-slate-300 flex items-center justify-center text-sm">
            Loading Architectural Editor…
          </div>
        }
      >
        <ParametricEditorPage />
      </Suspense>
    );
  }

  // Public Landing Page
  if (path === '/') return <ProjectGallery user={user} />;

  // Public Demo Project: The Aurelia Villa (no sign-in required)
  if (isAurelia) {
    return (
      <div className="relative w-screen h-dvh bg-[#0d1117] text-slate-100 overflow-hidden">
        <main className="relative w-full h-full">
          <Viewport3D />
          <TopBanners />
          <ControlPanel />
          <FloatingControls />
          <MobileJoystick />
        </main>
        {loading && (
          <div
            role="status"
            aria-live="polite"
            className="fixed inset-0 z-[100] bg-gradient-to-br from-[#161b22] via-[#0d1117] to-[#11161d] flex flex-col items-center justify-center gap-3"
          >
            <div className="w-10 h-10 rounded-full border-2 border-white/15 border-t-[#f2b84b] animate-spin" />
            <p className="text-sm font-bold tracking-widest uppercase text-white">The Aurelia Villa</p>
            <p className="text-xs text-slate-400">Preparing textures &amp; 3D geometry…</p>
          </div>
        )}
        <HelpDialog />
      </div>
    );
  }

  // Wait for server session check on protected routes
  if (!authChecked) {
    return (
      <div className="min-h-screen w-full bg-[#0d1117] text-slate-300 flex items-center justify-center text-sm">
        Checking session…
      </div>
    );
  }

  // Redirect unauthenticated users to Login with safe return path
  if (!user && (isDashboard || isAdmin || isRequestAccess || isTicketCounter)) {
    window.location.replace(`/login?next=${encodeURIComponent(path)}`);
    return null;
  }

  if (isDashboard && user) return <DashboardPage user={user} />;
  if (isAdmin && user) return <AdminDashboard user={user} />;
  if (isRequestAccess && user) return <AccessRequestPage user={user} />;

  // Restricted Institutional Project: Temple Ticket Counter
  if (isTicketCounter && user) {
    if (ticketAccess === 'checking') {
      return (
        <div className="min-h-screen w-full bg-[#0d1117] text-slate-300 flex items-center justify-center text-sm">
          Verifying workspace authorization…
        </div>
      );
    }
    if (ticketAccess !== 'allowed') {
      return <AccessRequestPage user={user} />;
    }
    return (
      <Suspense
        fallback={
          <div className="min-h-screen w-full bg-[#0d1117] text-slate-300 flex items-center justify-center text-sm">
            Loading authorized workspace…
          </div>
        }
      >
        <TicketCounterViewer />
      </Suspense>
    );
  }

  return <ProjectGallery user={user} />;
};

export default App;
