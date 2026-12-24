import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, Send } from 'lucide-react';
import { AppUser } from '../lib/authClient';

interface AccessRequestPageProps {
  user: AppUser;
  projectId?: string;
  projectName?: string;
}

export const AccessRequestPage: React.FC<AccessRequestPageProps> = ({
  user,
  projectId = 'VMK-ARCH-002',
  projectName = 'Temple Ticket Counter',
}) => {
  const [name, setName] = useState(user.name || '');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [existing, setExisting] = useState<{ id: string; status: string; createdAt: string; reason: string } | null>(null);

  useEffect(() => {
    fetch('/api/access-requests/mine', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { requests: [] }))
      .then((data) => {
        const match = (data.requests || []).find(
          (req: { project_id: string }) => req.project_id === projectId
        );
        if (match) setExisting(match);
      });
  }, [projectId, submitted]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/access-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ projectId, name, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit access request.');
        return;
      }
      setSubmitted(true);
      setReason('');
    } catch {
      setError('Network error submitting request.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0d1117] text-slate-100 flex items-center justify-center p-5">
      <div className="w-full max-w-lg space-y-4">
        <a
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#f2b84b]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Dashboard</span>
        </a>

        <div className="bg-[#131922] border border-slate-800 rounded-2xl p-6 sm:p-7 shadow-2xl space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#f2b84b]" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Restricted Institutional Project</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                {projectName} ({projectId}) · Organization: CUBE
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            This project requires explicit administrator authorization. Verified accounts do not
            automatically receive access to institutional workspaces.
          </p>

          {existing && (
            <div className="rounded-xl border border-slate-700 bg-[#0d1117] p-3.5 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Latest request status</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-[#f2b84b] font-semibold">
                  {existing.status}
                </span>
              </div>
              <p className="text-slate-400">Reason: {existing.reason}</p>
            </div>
          )}

          {submitted && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Access request submitted. An administrator will review it shortly.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Full Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#0d1117] border border-slate-700 text-sm text-white focus:border-[#f2b84b] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Verified Email</label>
              <input
                disabled
                value={user.email}
                className="w-full h-10 px-3 rounded-xl bg-[#0d1117]/60 border border-slate-800 text-sm text-slate-400"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Reason for requesting access</label>
              <textarea
                required
                minLength={10}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="State your role, organization, and reason for reviewing this institutional project…"
                className="w-full p-3 rounded-xl bg-[#0d1117] border border-slate-700 text-sm text-white focus:border-[#f2b84b] focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy || existing?.status === 'PENDING'}
              className="w-full h-10 rounded-xl bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{existing?.status === 'PENDING' ? 'Request Pending Review' : 'Submit Access Request'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
