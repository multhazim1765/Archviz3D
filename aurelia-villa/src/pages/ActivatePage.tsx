import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Loader2, Lock } from 'lucide-react';
import { authClient } from '../lib/authClient';

export const ActivatePage: React.FC = () => {
  const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const token = params.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError('Missing activation token. Please use the link from your email.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth-ext/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not activate account.');
        return;
      }

      // Sign in automatically with the newly set password
      const signInRes = await authClient.signIn.email({
        email: data.email,
        password,
      });
      setDone(true);
      setTimeout(() => {
        window.location.href = signInRes.error ? '/login' : (data.redirectTo || '/dashboard');
      }, 1000);
    } catch {
      setError('Network error activating account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0d1117] text-slate-100 flex items-center justify-center p-5">
      <div className="w-full max-w-md space-y-5">
        <a href="/login" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#f2b84b]">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Sign In</span>
        </a>

        <div className="bg-[#131922] border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#f2b84b] text-[#0d1117] flex items-center justify-center font-black text-lg">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white leading-tight">Activate Your Account</h1>
              <p className="text-xs text-slate-400">Set your password to open your approved project</p>
            </div>
          </div>

          {done ? (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Password saved &amp; account activated! Redirecting…</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">New Password (min 8 chars)</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Choose a strong password"
                    className="w-full h-11 pl-10 pr-3 rounded-xl bg-[#0d1117] border border-slate-700 focus:border-[#f2b84b] focus:outline-none text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Confirm Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full h-11 pl-10 pr-3 rounded-xl bg-[#0d1117] border border-slate-700 focus:border-[#f2b84b] focus:outline-none text-sm text-white"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-xl bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>{busy ? 'Activating…' : 'Set Password & Open Project'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
