import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { authClient, fetchHealthStatus, safeRedirectPath } from '../lib/authClient';

export const LoginPage: React.FC = () => {
  const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const redirectTo = safeRedirectPath(params.get('next'), '/dashboard');

  const [method, setMethod] = useState<'password' | 'otp'>('password');
  const [otpStep, setOtpStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [health, setHealth] = useState<{ dbConfigured: boolean; resendConfigured: boolean } | null>(null);

  useEffect(() => {
    fetchHealthStatus().then((h) => setHealth(h));
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await authClient.signIn.email({ email: cleaned, password });
      if (res.error) {
        setError(res.error.message || 'Invalid email or password.');
        return;
      }
      window.location.href = redirectTo;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendAdminSetup = async () => {
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@')) {
      setError('Enter your email address first, then click Set / Reset Admin Password.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/auth-ext/admin-send-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleaned }),
      });
      const data = await res.json();
      setNotice(data.message || 'If this matches the administrator email, a password setup link has been sent.');
    } catch {
      setError('Could not request setup link.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await authClient.emailOtp.sendVerificationOtp({
        email: cleaned,
        type: 'sign-in',
      });
      if (res.error) {
        setError(res.error.message || 'Unable to send verification code.');
        return;
      }
      setOtpStep('otp');
      setCooldown(60);
      setNotice(`A 6-digit verification code has been sent to ${cleaned}. It expires in 5 minutes.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error sending verification code.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.replace(/\D/g, '');
    if (code.length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await authClient.signIn.emailOtp({
        email: email.trim().toLowerCase(),
        otp: code,
      });
      if (res.error) {
        setError(res.error.message || 'Invalid or expired verification code.');
        return;
      }
      window.location.href = redirectTo;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const missingSetup = health && (!health.dbConfigured || !health.resendConfigured);

  return (
    <div className="min-h-screen w-full bg-[#0d1117] text-slate-100 flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-md space-y-5">
        <a href="/" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#f2b84b]">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to homepage</span>
        </a>

        <div className="bg-[#131922] border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#f2b84b] text-[#0d1117] flex items-center justify-center font-black text-lg shadow">
              V
            </div>
            <div>
              <h1 className="text-lg font-bold text-white leading-tight">VMAKITEC ArchViz 3D</h1>
              <p className="text-xs text-slate-400">Sign in to your workspace</p>
            </div>
          </div>

          {/* Method Switcher */}
          <div className="grid grid-cols-2 gap-1 bg-[#0d1117] p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => { setMethod('password'); setError(null); setNotice(null); }}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                method === 'password' ? 'bg-[#f2b84b] text-[#0d1117]' : 'text-slate-300 hover:text-white'
              }`}
            >
              Password
            </button>
            <button
              type="button"
              onClick={() => { setMethod('otp'); setError(null); setNotice(null); }}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                method === 'otp' ? 'bg-[#f2b84b] text-[#0d1117]' : 'text-slate-300 hover:text-white'
              }`}
            >
              Email OTP
            </button>
          </div>

          {missingSetup && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200 leading-relaxed">
              <strong>Setup required:</strong> Configure TiDB Cloud &amp; Resend credentials in <code>.env.local</code>.
            </div>
          )}

          {method === 'password' ? (
            <form onSubmit={handlePasswordSignIn} className="space-y-4">
              <div>
                <label htmlFor="pw-email" className="block text-xs font-medium text-slate-300 mb-1.5">Email address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="pw-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="w-full h-11 pl-10 pr-3 rounded-xl bg-[#0d1117] border border-slate-700 focus:border-[#f2b84b] focus:outline-none text-sm text-white placeholder-slate-500"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="pw-pass" className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="pw-pass"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 pl-10 pr-3 rounded-xl bg-[#0d1117] border border-slate-700 focus:border-[#f2b84b] focus:outline-none text-sm text-white placeholder-slate-500"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-xl bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                <span>{busy ? 'Signing in…' : 'Sign In with Password'}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleSendAdminSetup}
                className="w-full text-[11px] text-slate-400 hover:text-[#f2b84b] underline"
              >
                Set or reset administrator password via email
              </button>
            </form>
          ) : otpStep === 'email' ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300 mb-1.5">Email address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="w-full h-11 pl-10 pr-3 rounded-xl bg-[#0d1117] border border-slate-700 focus:border-[#f2b84b] focus:outline-none text-sm text-white placeholder-slate-500"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-xl bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                <span>{busy ? 'Sending code…' : 'Send Verification Code'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label htmlFor="auth-otp" className="block text-xs font-medium text-slate-300 mb-1.5">6-digit verification code</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    autoFocus
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full h-12 pl-10 pr-3 rounded-xl bg-[#0d1117] border border-slate-700 focus:border-[#f2b84b] focus:outline-none text-center font-mono text-xl tracking-[0.4em] text-[#f2b84b]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-xl bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>{busy ? 'Verifying…' : 'Verify and Sign In'}</span>
              </button>
              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => { setOtpStep('email'); setOtp(''); setError(null); setNotice(null); }}
                  className="text-slate-400 hover:text-white underline"
                >
                  Change email
                </button>
                <button
                  type="button"
                  disabled={cooldown > 0 || busy}
                  onClick={() => handleSendOtp()}
                  className="text-[#f2b84b] hover:underline disabled:text-slate-500 disabled:no-underline"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                </button>
              </div>
            </form>
          )}

          {notice && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-200">{notice}</div>
          )}
          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">{error}</div>
          )}
        </div>
        <p className="text-center text-[11px] text-slate-500">Secured by Better Auth &middot; Delivered via Resend</p>
      </div>
    </div>
  );
};
