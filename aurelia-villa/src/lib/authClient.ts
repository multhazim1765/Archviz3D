import { createAuthClient } from 'better-auth/react';
import { emailOTPClient } from 'better-auth/client/plugins';

export const authClient = createAuthClient({
  baseURL: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173',
  plugins: [emailOTPClient()],
});

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: string;
  emailVerified: boolean;
}

export interface ApiProject {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: 'DEMO' | 'INSTITUTIONAL' | string;
  organization: string | null;
  accessPolicy: string;
  route: string;
  thumbnail: string | null;
  summary: string | null;
  authorized: boolean;
  permissions: string[];
}

export async function fetchHealthStatus(): Promise<{
  ok: boolean;
  authConfigured: boolean;
  dbConfigured: boolean;
  resendConfigured: boolean;
}> {
  try {
    const res = await fetch('/api/health', { credentials: 'include' });
    if (!res.ok) return { ok: false, authConfigured: false, dbConfigured: false, resendConfigured: false };
    return await res.json();
  } catch {
    return { ok: false, authConfigured: false, dbConfigured: false, resendConfigured: false };
  }
}

export async function fetchCurrentUser(): Promise<AppUser | null> {
  try {
    const res = await fetch('/api/me', { credentials: 'include', cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    return data.user ?? null;
  } catch {
    return null;
  }
}

/** Validates internal-only redirect paths to prevent open-redirect vulnerabilities */
export function safeRedirectPath(raw: string | null | undefined, fallback = '/dashboard'): string {
  if (!raw) return fallback;
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return fallback;
  return raw;
}
