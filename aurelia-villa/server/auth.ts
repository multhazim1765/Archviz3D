import { betterAuth } from 'better-auth';
import { emailOTP } from 'better-auth/plugins';
import { Resend } from 'resend';
import { getDbPool, isDbConfigured, isResendConfigured } from './db.js';
import { buildOtpEmailHtml, buildOtpEmailText } from './emailTemplates.js';

const resend = isResendConfigured() ? new Resend(process.env.RESEND_API_KEY) : null;

// In-memory 60-second cooldown tracker per email (in addition to Better Auth rateLimit)
const otpCooldownMap = new Map<string, number>();
const OTP_COOLDOWN_MS = 60_000;

export function checkOtpCooldown(email: string): { allowed: boolean; retryAfterSec: number } {
  const key = email.trim().toLowerCase();
  const last = otpCooldownMap.get(key) ?? 0;
  const elapsed = Date.now() - last;
  if (elapsed < OTP_COOLDOWN_MS) {
    return { allowed: false, retryAfterSec: Math.ceil((OTP_COOLDOWN_MS - elapsed) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function markOtpSent(email: string): void {
  otpCooldownMap.set(email.trim().toLowerCase(), Date.now());
}

export function createAuthInstance() {
  if (!isDbConfigured()) {
    throw new Error('Cannot initialize Better Auth: TiDB Cloud database is not configured in .env.local.');
  }
  const baseURL = process.env.BETTER_AUTH_URL || 'http://localhost:5173';
  const isProd = process.env.NODE_ENV === 'production' || baseURL.startsWith('https://');

  return betterAuth({
    appName: 'VMAKITEC ArchViz 3D',
    baseURL,
    secret: process.env.BETTER_AUTH_SECRET,
    database: getDbPool(),
    trustedOrigins: [
      'http://localhost:5173',
      'http://localhost:3001',
      'https://archviz.vmakitec.tech',
    ],
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // refresh daily
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 20,
      customRules: {
        '/email-otp/send-verification-otp': { window: 60, max: 3 },
        '/sign-in/email-otp': { window: 60, max: 6 },
      },
    },
    advanced: {
      useSecureCookies: isProd,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
      },
    },
    user: {
      additionalFields: {
        role: {
          type: 'string',
          required: false,
          defaultValue: 'user',
          input: false, // Users can NEVER set or elevate their own role
        },
      },
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 300, // 5 minutes
        allowedAttempts: 3,
        sendVerificationOnSignUp: true,
        async sendVerificationOTP({ email, otp, type }) {
          if (!resend || !isResendConfigured()) {
            throw new Error(
              'Resend API key is not configured yet. Please add RESEND_API_KEY in .env.local.'
            );
          }
          const fromEmail =
            process.env.RESEND_FROM_EMAIL || 'VMAKITEC ArchViz <archviz@vmakitec.tech>';

          const { error } = await resend.emails.send({
            from: fromEmail,
            to: [email],
            subject:
              type === 'email-verification'
                ? 'Verify your email — VMAKITEC ArchViz 3D'
                : 'Your VMAKITEC ArchViz 3D sign-in code',
            html: buildOtpEmailHtml(otp, type),
            text: buildOtpEmailText(otp),
          });

          if (error) {
            console.error('[Resend OTP Delivery Error]', error.message);
            throw new Error('Failed to send verification email. Please verify Resend domain and API key.');
          }
          markOtpSent(email);
        },
      }),
    ],
  });
}

let _auth: ReturnType<typeof createAuthInstance> | null = null;

export function getAuth() {
  if (!_auth) {
    _auth = createAuthInstance();
  }
  return _auth;
}
