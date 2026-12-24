import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Shield, Trash2, Users, X } from 'lucide-react';
import { AppUser } from '../lib/authClient';

interface AdminDashboardProps {
  user: AppUser;
}

type AdminTab = 'overview' | 'requests' | 'permissions' | 'users' | 'audit';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ user }) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState({ users: 0, projects: 0, pendingRequests: 0, activeGrants: 0 });
  const [requests, setRequests] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const loadAll = async () => {
    const [o, r, p, u, l] = await Promise.all([
      fetch('/api/admin/overview', { credentials: 'include' }).then(async (x) =>
        x.ok ? ((await x.json()) as { users?: number; projects?: number; pendingRequests?: number; activeGrants?: number }) : ({} as { users?: number; projects?: number; pendingRequests?: number; activeGrants?: number })
      ),
      fetch('/api/admin/access-requests', { credentials: 'include' }).then((x) => (x.ok ? x.json() : { requests: [] })),
      fetch('/api/admin/permissions', { credentials: 'include' }).then((x) => (x.ok ? x.json() : { permissions: [] })),
      fetch(`/api/admin/users?q=${encodeURIComponent(userSearch)}`, { credentials: 'include' }).then((x) =>
        x.ok ? x.json() : { users: [] }
      ),
      fetch('/api/admin/audit-logs', { credentials: 'include' }).then((x) => (x.ok ? x.json() : { logs: [] })),
    ]);
    setOverview({
      users: o.users ?? 0,
      projects: o.projects ?? 0,
      pendingRequests: o.pendingRequests ?? 0,
      activeGrants: o.activeGrants ?? 0,
    });
    setRequests(r.requests || []);
    setPermissions(p.permissions || []);
    setUsers(u.users || []);
    setLogs(l.logs || []);
  };

  useEffect(() => {
    loadAll();
  }, [userSearch]);

  const decideRequest = async (id: string, decision: 'APPROVED' | 'REJECTED', perms: string[]) => {
    const res = await fetch(`/api/admin/access-requests/${id}/decide`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ decision, permissions: perms }),
    });
    if (res.ok) {
      const data = await res.json();
      setMsg(
        decision === 'APPROVED'
          ? data.activationEmailSent
            ? 'Approved! Activation email with Set-Password link sent to the user.'
            : 'Approved! (Activation email could not be sent — check Resend key.)'
          : 'Request rejected.'
      );
      await loadAll();
    }
  };

  const resendActivation = async (id: string) => {
    const res = await fetch(`/api/admin/access-requests/${id}/resend-activation`, {
      method: 'POST',
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      setMsg(data.ok ? 'Activation email resent to user.' : 'Failed to resend activation email.');
    }
  };

  const revokePermission = async (userId: string, projectId: string) => {
    const res = await fetch('/api/admin/permissions/revoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ userId, projectId }),
    });
    if (res.ok) {
      setMsg('Project permission revoked.');
      await loadAll();
    }
  };

  if (user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#0d1117] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md bg-[#131922] border border-rose-500/40 rounded-2xl p-6 text-center space-y-3">
          <h1 className="text-lg font-bold text-rose-300">Administrator Access Required</h1>
          <p className="text-xs text-slate-400">Your account does not have administrator privileges.</p>
          <a href="/dashboard" className="inline-block px-4 py-2 rounded-lg bg-[#f2b84b] text-[#0d1117] text-xs font-bold">
            Return to Dashboard
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d1117] text-slate-100">
      <header className="sticky top-0 z-30 bg-[#0d1117]/95 border-b border-slate-800 px-5 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-[#f2b84b]" />
          <div>
            <h1 className="text-sm font-bold text-white leading-none">VMAKITEC Admin Console</h1>
            <p className="text-[11px] text-slate-400">{user.email}</p>
          </div>
        </div>
        <a
          href="/dashboard"
          className="px-3 py-1.5 rounded-lg bg-[#171e28] border border-slate-700 text-xs text-slate-200 inline-flex items-center gap-1.5 hover:bg-[#1f2937]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Dashboard
        </a>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-6 space-y-5">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['overview', 'Overview'],
              ['requests', `Access Requests (${overview.pendingRequests})`],
              ['permissions', 'Project Permissions'],
              ['users', 'Users'],
              ['audit', 'Audit Logs'],
            ] as [AdminTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border ${
                tab === id
                  ? 'bg-[#f2b84b] text-[#0d1117] border-[#f2b84b]'
                  : 'bg-[#131922] text-slate-300 border-slate-800 hover:bg-[#1a2230]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {msg && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
            {msg}
          </div>
        )}

        {tab === 'overview' && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Registered Users', val: overview.users },
              { label: 'Managed Projects', val: overview.projects },
              { label: 'Pending Requests', val: overview.pendingRequests },
              { label: 'Active Grants', val: overview.activeGrants },
            ].map((s) => (
              <div key={s.label} className="bg-[#131922] border border-slate-800 rounded-xl p-4">
                <div className="text-2xl font-extrabold text-[#f2b84b]">{s.val}</div>
                <div className="text-xs text-slate-400 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {tab === 'requests' && (
          <div className="space-y-3">
            {requests.length === 0 ? (
              <div className="text-xs text-slate-400 py-8">No access requests found.</div>
            ) : (
              requests.map((r) => (
                <div
                  key={r.id}
                  className="bg-[#131922] border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{r.requester_name}</span>
                      <span className="text-slate-400">{r.requester_email}</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-[#f2b84b] font-semibold">
                        {r.status}
                      </span>
                    </div>
                    <p className="text-slate-300">Project: {r.project_name || r.project_id}</p>
                    <p className="text-slate-400">Reason: {r.reason}</p>
                  </div>
                  {r.status === 'PENDING' && (
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => decideRequest(r.id, 'APPROVED', ['VIEW', 'EXPORT'])}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve &amp; Send Activation
                      </button>
                      <button
                        type="button"
                        onClick={() => decideRequest(r.id, 'REJECTED', [])}
                        className="px-3 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  )}
                  {r.status === 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => resendActivation(r.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#1a2230] hover:bg-[#232e42] border border-slate-700 text-[#f2b84b] text-xs font-semibold shrink-0"
                    >
                      Resend Activation Email
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'permissions' && (
          <div className="space-y-2">
            {permissions.length === 0 ? (
              <div className="text-xs text-slate-400 py-8">No active explicit permissions yet.</div>
            ) : (
              permissions.map((p) => (
                <div
                  key={p.id}
                  className="bg-[#131922] border border-slate-800 rounded-xl p-3.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-semibold text-white">{p.user_email}</span>
                    <span className="text-slate-400"> → {p.project_name} ({p.permission})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => revokePermission(p.user_id, p.project_id)}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Revoke
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#f2b84b]" />
              <input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users by email…"
                className="h-9 px-3 rounded-lg bg-[#131922] border border-slate-700 text-xs text-white focus:border-[#f2b84b] focus:outline-none"
              />
            </div>
            <div className="space-y-2">
              {users.map((u) => (
                <div key={u.id} className="bg-[#131922] border border-slate-800 rounded-xl p-3.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-white">{u.email}</span>
                    <span className="text-slate-400 ml-2">({u.role})</span>
                  </div>
                  <span className={u.emailVerified ? 'text-emerald-400' : 'text-amber-400'}>
                    {u.emailVerified ? 'Verified' : 'Unverified'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'audit' && (
          <div className="space-y-2">
            {logs.length === 0 ? (
              <div className="text-xs text-slate-400 py-8">No audit logs recorded yet.</div>
            ) : (
              logs.map((l) => (
                <div key={l.id} className="bg-[#131922] border border-slate-800 rounded-xl p-3 text-xs flex justify-between gap-4">
                  <div>
                    <span className="font-mono text-[#f2b84b]">{l.action}</span>
                    <span className="text-slate-300 ml-2">{l.actor_email || 'system'}</span>
                  </div>
                  <span className="text-slate-500 font-mono">{new Date(l.createdAt).toLocaleString()}</span>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
};
