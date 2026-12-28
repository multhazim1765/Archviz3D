import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Box,
  Lock,
  LogOut,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ApiProject, AppUser, authClient } from '../lib/authClient';

interface DashboardPageProps {
  user: AppUser;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ user }) => {
  const [projects, setProjects] = useState<ApiProject[]>([]);
  const [requests, setRequests] = useState<{ id: string; project_id: string; status: string; project_name?: string }[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'DEMO' | 'INSTITUTIONAL'>('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/projects', { credentials: 'include' }).then((r) => (r.ok ? r.json() : { projects: [] })),
      fetch('/api/access-requests/mine', { credentials: 'include' }).then((r) => (r.ok ? r.json() : { requests: [] })),
    ])
      .then(([pData, rData]) => {
        setProjects(pData.projects || []);
        setRequests(rData.requests || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = async () => {
    await authClient.signOut();
    window.location.href = '/';
  };

  const filtered = projects.filter((p) => {
    if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        (p.organization || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const demoProjects = filtered.filter((p) => p.category === 'DEMO');
  const instProjects = filtered.filter((p) => p.category === 'INSTITUTIONAL');

  return (
    <div className="min-h-screen w-full bg-[#0d1117] text-slate-100 flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-30 bg-[#0d1117]/95 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <a href="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#f2b84b] text-[#0d1117] flex items-center justify-center font-black text-base shadow">
              V
            </div>
            <div>
              <span className="text-base font-bold text-white block leading-none">VMAKITEC ArchViz</span>
              <span className="text-[11px] text-slate-400">Authenticated Workspace</span>
            </div>
          </a>

          <div className="flex items-center gap-2.5">
            <a
              href="/cad-viewer"
              className="px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/50 text-sky-200 hover:bg-sky-500/25 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Box className="w-3.5 h-3.5" />
              <span>2D CAD Viewer</span>
            </a>
            {user.role === 'admin' && (
              <a
                href="/admin"
                className="px-3 py-1.5 rounded-lg bg-[#f2b84b]/15 border border-[#f2b84b]/50 text-[#f2b84b] hover:bg-[#f2b84b]/25 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin</span>
              </a>
            )}
            <div className="hidden sm:block text-right pr-2">
              <div className="text-xs font-semibold text-white">{user.email}</div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">{user.role}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg bg-[#171e28] hover:bg-[#1f2937] border border-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-5 py-8 space-y-8">
        {/* Search & Filter bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-white">Project Dashboard</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Access your authorized architectural demos and institutional workspaces.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search projects…"
                className="h-9 pl-8 pr-3 rounded-lg bg-[#131922] border border-slate-700 text-xs text-white focus:border-[#f2b84b] focus:outline-none"
              />
            </div>
            {(['ALL', 'DEMO', 'INSTITUTIONAL'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`h-9 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[#f2b84b] text-[#0d1117] border-[#f2b84b]'
                    : 'bg-[#131922] text-slate-300 border-slate-700 hover:bg-[#1a2230]'
                }`}
              >
                {cat === 'ALL' ? 'All' : cat === 'DEMO' ? 'Demo' : 'Institutional'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-400">Loading workspace…</div>
        ) : (
          <>
            {/* Demo Workspace */}
            {demoProjects.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#f2b84b]" />
                  <h2 className="text-lg font-bold text-white">Demo Workspace</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {demoProjects.map((p) => (
                    <article
                      key={p.id}
                      className="bg-[#131922] border border-slate-800 hover:border-[#f2b84b]/60 rounded-2xl overflow-hidden flex flex-col sm:flex-row transition-colors"
                    >
                      <img
                        src={p.thumbnail || '/showcase/aurelia-preview.png'}
                        alt={p.name}
                        className="w-full sm:w-44 h-44 sm:h-auto object-cover bg-[#171e28]"
                      />
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-mono text-[#f2b84b]">{p.id}</span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-semibold">
                              Authorized
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-white">{p.name}</h3>
                          <p className="text-xs text-slate-400 mt-1 line-clamp-2">{p.summary}</p>
                        </div>
                        <a
                          href={p.route}
                          className="h-9 px-4 rounded-lg bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] font-bold text-xs inline-flex items-center justify-between"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Box className="w-3.5 h-3.5" /> Open Project
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* Institutional Workspace */}
            {instProjects.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#f2b84b]" />
                  <h2 className="text-lg font-bold text-white">Institutional Workspace</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {instProjects.map((p) => {
                    const pendingReq = requests.find((r) => r.project_id === p.id && r.status === 'PENDING');
                    return (
                      <article
                        key={p.id}
                        className="bg-[#131922] border border-slate-800 rounded-2xl overflow-hidden flex flex-col sm:flex-row"
                      >
                        <img
                          src={p.thumbnail || '/showcase/institutional-locked.svg'}
                          alt={p.name}
                          className="w-full sm:w-44 h-44 sm:h-auto object-cover bg-[#171e28]"
                        />
                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span className="text-[10px] font-mono text-[#f2b84b]">{p.id}</span>
                              {p.organization && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                                  Org: {p.organization}
                                </span>
                              )}
                              {p.authorized ? (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-semibold inline-flex items-center gap-1">
                                  <ShieldCheck className="w-3 h-3" /> Authorized
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10px] font-semibold inline-flex items-center gap-1">
                                  <Lock className="w-3 h-3" /> Restricted
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-bold text-white">{p.name}</h3>
                            <p className="text-xs text-slate-400 mt-1">{p.summary}</p>
                            {!p.authorized && pendingReq && (
                              <p className="text-[11px] text-amber-300 mt-1.5">
                                Access request status: <strong>PENDING</strong>
                              </p>
                            )}
                          </div>
                          {p.authorized ? (
                            <a
                              href={p.route}
                              className="h-9 px-4 rounded-lg bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] font-bold text-xs inline-flex items-center justify-between"
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <Box className="w-3.5 h-3.5" /> Open Workspace
                              </span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <a
                              href={`/request-access?project=${encodeURIComponent(p.id)}`}
                              className="h-9 px-4 rounded-lg bg-[#1a2230] hover:bg-[#232e42] border border-slate-700 text-white font-semibold text-xs inline-flex items-center justify-between"
                            >
                              <span>{pendingReq ? 'View Request Status' : 'Request Access'}</span>
                              <ArrowRight className="w-3.5 h-3.5 text-[#f2b84b]" />
                            </a>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
};
