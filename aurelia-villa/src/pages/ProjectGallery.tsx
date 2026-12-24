import React from 'react';
import {
  ArrowRight,
  Box,
  Compass,
  Film,
  Footprints,
  Layers,
  Lock,
  LogIn,
  Mail,
  Shield,
  Sparkles,
} from 'lucide-react';
import { AppUser, authClient } from '../lib/authClient';

interface ProjectGalleryProps {
  user?: AppUser | null;
}

const DEMO_CARDS = [
  {
    id: 'VMK-VILLA-001',
    name: 'The Aurelia Villa',
    subtitle: '4BHK Modern Luxury Duplex',
    thumbnail: '/showcase/aurelia-preview.png',
    description:
      'Contemporary 4BHK duplex villa on a 50′ × 70′ east-facing plot featuring a double-height living room, luxury vehicles, internal staircase, and walkable roof terrace.',
    plotSummary: '50′ × 70′ Plot',
    levelsSummary: 'Ground + First + Roof',
    route: '/projects/aurelia-villa',
  },
  {
    id: 'VMK-HOME-003',
    name: 'The Solaris Residence',
    subtitle: 'Contemporary Duplex & 2BHK Upper Suite',
    thumbnail: '/showcase/solaris-preview.jpg',
    description:
      'Sunlit 35′-5″ × 49′-9″ contemporary residence featuring a double-height dining hall with skylight, side garden strip, portico parking, and a 2BHK upper floor.',
    plotSummary: '35′-5″ × 49′-9″ Plot',
    levelsSummary: 'Ground + First + Roof',
    route: '/solaris',
  },
];

export const ProjectGallery: React.FC<ProjectGalleryProps> = ({ user = null }) => {
  const handleLogout = async () => {
    await authClient.signOut();
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen w-full overflow-y-auto bg-[#0d1117] text-slate-100 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#0d1117]/92 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#f2b84b] text-[#0d1117] flex items-center justify-center font-black text-base shadow">
              V
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-white block leading-none">
                VMAKITEC ArchViz 3D
              </span>
              <span className="text-[11px] text-slate-400">
                VMAKITEC Services and Tech Solutions
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user ? (
              <>
                <a
                  href="/dashboard"
                  className="px-3.5 py-2 rounded-lg bg-[#171e28] hover:bg-[#1f2937] border border-slate-700 text-xs font-semibold text-white"
                >
                  Dashboard
                </a>
                {user.role === 'admin' && (
                  <a
                    href="/admin"
                    className="px-3 py-2 rounded-lg bg-[#f2b84b]/15 border border-[#f2b84b]/40 text-[#f2b84b] text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Shield className="w-3.5 h-3.5" /> Admin
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-2 rounded-lg bg-[#171e28] hover:bg-[#1f2937] border border-slate-700 text-xs text-slate-300"
                >
                  Logout
                </button>
              </>
            ) : (
              <a
                href="/login"
                className="px-4 py-2 rounded-lg bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </a>
            )}
            <a
              href="mailto:contact@vmakitec.tech?subject=VMAKITEC%20ArchViz%203D%20Inquiry"
              className="hidden sm:inline-flex px-3.5 py-2 rounded-lg bg-[#171e28] hover:bg-[#1f2937] border border-slate-700 text-xs font-semibold text-white items-center gap-1.5 transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-[#f2b84b]" />
              <span>Contact</span>
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-5 py-10 md:py-14 space-y-12">
        {/* Hero */}
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#171e28] border border-slate-700 text-[#f2b84b] text-xs font-medium mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Authenticated Real-Time WebGL Architecture Platform</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
            VMAKITEC Architectural Visualization Portfolio
          </h1>
          <p className="mt-3 text-sm md:text-base text-slate-400 leading-relaxed">
            Sign in with passwordless email verification to explore our interactive residential
            demonstrations or request authorized access to restricted institutional workspaces.
          </p>
        </div>

        {/* Category A: Architectural Demo Projects */}
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#f2b84b]" />
                Architectural Demo Projects
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Open to everyone — no sign-in required.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold">
              Demo Project
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {DEMO_CARDS.map((proj) => (
              <article
                key={proj.id}
                className="group bg-[#131922] border border-slate-800 hover:border-[#f2b84b]/70 rounded-2xl overflow-hidden shadow-2xl transition-all flex flex-col"
              >
                <div className="relative h-56 bg-[#171e28] overflow-hidden">
                  <img
                    src={proj.thumbnail}
                    alt={proj.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#131922] via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0d1117]/90 border border-slate-700 text-[11px] font-mono text-[#f2b84b]">
                    {proj.id}
                  </span>
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-[11px] font-semibold text-emerald-200">
                    Demo Project
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <h3 className="text-xl font-bold text-white">{proj.name}</h3>
                    <p className="text-xs text-[#f2b84b] font-medium mt-0.5">{proj.subtitle}</p>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">{proj.description}</p>
                    <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-300">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1a2230] border border-slate-700/70">
                        <Compass className="w-3.5 h-3.5 text-[#f2b84b]" />
                        {proj.plotSummary}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1a2230] border border-slate-700/70">
                        <Layers className="w-3.5 h-3.5 text-[#f2b84b]" />
                        {proj.levelsSummary}
                      </span>
                    </div>
                  </div>

                  <a
                    href={proj.route}
                    className="w-full min-h-[44px] px-5 rounded-xl bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] font-bold text-sm flex items-center justify-between transition-colors shadow-md"
                  >
                    <span className="flex items-center gap-2">
                      <Box className="w-4 h-4" />
                      <span>Explore 3D Project</span>
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Category B: Institutional Project Workspace (NO confidential model previews or dimensions leaked!) */}
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#f2b84b]" />
                Institutional Project Workspace
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Protected client &amp; institutional visualizations requiring explicit authorization.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-semibold">
              Restricted Access
            </span>
          </div>

          <article className="bg-[#131922] border border-slate-800 rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2">
            <div className="bg-[#0f141c] flex items-center justify-center p-4">
              <img
                src="/showcase/institutional-locked.svg"
                alt="Restricted Institutional Workspace"
                className="w-full h-56 object-contain"
              />
            </div>
            <div className="p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#0d1117] border border-slate-700 text-[11px] font-mono text-[#f2b84b]">
                    VMK-ARCH-002
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[11px] font-medium">
                    Organization: CUBE
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-semibold inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Restricted Access
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white">Temple Ticket Counter</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Confidential institutional architectural workspace. Detailed geometry, dimensions,
                  and exports are accessible only to explicitly authorized accounts approved by a
                  VMAKITEC administrator.
                </p>
              </div>
              <a
                href={user ? '/projects/temple-ticket-counter' : '/login?next=%2Fprojects%2Ftemple-ticket-counter'}
                className="w-full min-h-[44px] px-5 rounded-xl bg-[#1a2230] hover:bg-[#232e42] border border-slate-700 text-white font-bold text-sm flex items-center justify-between transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#f2b84b]" />
                  <span>{user ? 'Open Authorized Workspace' : 'Sign In / Request Access'}</span>
                </span>
                <ArrowRight className="w-4 h-4 text-[#f2b84b]" />
              </a>
            </div>
          </article>
        </section>

        {/* Capabilities strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-300">
          {[
            { icon: Box, label: 'Exterior & Dollhouse' },
            { icon: Layers, label: 'Orthographic Plans' },
            { icon: Footprints, label: '1st-Person Walkthrough' },
            { icon: Film, label: 'Guided Cinematic Tour' },
          ].map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.label}
                className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-[#131922] border border-slate-800/80"
              >
                <Icon className="w-4 h-4 text-[#f2b84b] shrink-0" />
                <span className="font-medium">{cap.label}</span>
              </div>
            );
          })}
        </div>
      </main>

      <footer className="border-t border-slate-800/80 py-5 px-5 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} VMAKITEC Services and Tech Solutions ·{' '}
        <a href="https://vmakitec.tech" className="text-slate-400 hover:text-[#f2b84b]">
          vmakitec.tech
        </a>
      </footer>
    </div>
  );
};
