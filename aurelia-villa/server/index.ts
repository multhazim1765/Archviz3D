import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { Request, Response } from 'express';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import { hashPassword } from 'better-auth/crypto';
import { Resend } from 'resend';
import { getDbPool, isAuthConfigured, isDbConfigured, isEnvSet, isResendConfigured } from './db.js';
import { checkOtpCooldown, getAuth } from './auth.js';
import { buildActivationEmailHtml, buildAdminRequestNotifyHtml } from './emailTemplates.js';
import { evaluateWorkspaceAccess } from './studioWorkspace.js';

const resendClient = isResendConfigured() ? new Resend(process.env.RESEND_API_KEY) : null;

function getAppBaseUrl(req?: Request): string {
  if (process.env.BETTER_AUTH_URL && !process.env.BETTER_AUTH_URL.includes('YOUR_')) {
    return process.env.BETTER_AUTH_URL.replace(/\/+$/, '');
  }
  const proto = (req?.headers['x-forwarded-proto'] as string) || 'http';
  const host = (req?.headers['x-forwarded-host'] as string) || req?.headers.host || 'localhost:5173';
  return `${proto}://${host}`;
}

async function createAndSendActivationLink(params: {
  userId: string;
  email: string;
  userName: string;
  projectId: string | null;
  projectName: string;
  baseUrl: string;
  isAdminSetup?: boolean;
}): Promise<boolean> {
  if (!isDbConfigured() || !resendClient) return false;
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
  const pool = getDbPool();

  await pool.query(
    `INSERT INTO \`activation_tokens\` (id, token_hash, user_id, email, project_id, expiresAt)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [crypto.randomUUID(), tokenHash, params.userId, params.email, params.projectId, expiresAt]
  );

  const activationUrl = `${params.baseUrl}/activate?token=${encodeURIComponent(rawToken)}`;
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'VMAKITEC ArchViz <archviz@vmakitec.tech>';
  const { error } = await resendClient.emails.send({
    from: fromEmail,
    to: [params.email],
    subject: params.isAdminSetup
      ? 'Set your Administrator Password — VMAKITEC ArchViz 3D'
      : `Access Approved: Activate your account for ${params.projectName}`,
    html: buildActivationEmailHtml({
      userName: params.userName,
      projectName: params.projectName,
      activationUrl,
      isAdminSetup: params.isAdminSetup,
    }),
  });
  if (error) {
    console.error('[Resend Activation Email Error]', error.message);
    return false;
  }
  return true;
}

const app = express();
const PORT = Number(process.env.API_PORT || 3001);
const PRIVATE_ASSETS_DIR = path.resolve(process.cwd(), 'private-data');

// Non-secret health/status endpoint (works even before DB/Resend are filled in)
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'VMAKITEC ArchViz Auth & RBAC API',
    authConfigured: isAuthConfigured(),
    dbConfigured: isDbConfigured(),
    resendConfigured: isResendConfigured(),
  });
});

// Enforce 60-second server-side cooldown on OTP sends before hitting Better Auth
app.post('/api/auth/email-otp/send-verification-otp', express.json(), (req: Request, res: Response, next) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (email) {
    const cd = checkOtpCooldown(email);
    if (!cd.allowed) {
      res.status(429).json({
        error: `Please wait ${cd.retryAfterSec} seconds before requesting another verification code.`,
        retryAfterSec: cd.retryAfterSec,
      });
      return;
    }
  }
  next();
});

// Mount Better Auth handler at /api/auth/* (Express 5 compatible)
app.all('/api/auth/{*splat}', (req: Request, res: Response) => {
  if (!isDbConfigured()) {
    res.status(503).json({
      error: 'Authentication database (TiDB Cloud) is not configured yet. Please complete Step 5 in .env.local.',
    });
    return;
  }
  const auth = getAuth();
  return toNodeHandler(auth)(req, res);
});

app.use(express.json());

interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
  emailVerified: boolean;
}

async function getSessionUser(req: Request): Promise<SessionUser | null> {
  if (!isDbConfigured()) return null;
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session?.user) return null;
    const u = session.user as unknown as SessionUser;
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role || 'user',
      emailVerified: Boolean(u.emailVerified),
    };
  } catch {
    return null;
  }
}

async function logAudit(
  actor: SessionUser | null,
  action: string,
  targetType: string | null,
  targetId: string | null,
  details: Record<string, unknown>,
  req?: Request
) {
  if (!isDbConfigured()) return;
  try {
    const pool = getDbPool();
    await pool.query(
      `INSERT INTO \`audit_logs\` (id, actor_user_id, actor_email, action, target_type, target_id, details, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        actor?.id ?? null,
        actor?.email ?? null,
        action,
        targetType,
        targetId,
        JSON.stringify(details),
        req?.ip ?? null,
      ]
    );
  } catch (err) {
    console.error('[AuditLog Error]', err instanceof Error ? err.message : err);
  }
}

async function getUserProjectPermissions(user: SessionUser, projectId: string, category: string): Promise<string[]> {
  if (user.role === 'admin') return ['VIEW', 'EDIT', 'EXPORT', 'MANAGE'];
  if (category === 'DEMO' && user.emailVerified) return ['VIEW', 'EXPORT'];
  if (!isDbConfigured()) return [];

  const pool = getDbPool();
  const [rows] = await pool.query(
    `SELECT permission FROM \`project_access\`
     WHERE user_id = ? AND project_id = ? AND revoked_at IS NULL`,
    [user.id, projectId]
  );
  return (rows as { permission: string }[]).map((r) => r.permission);
}

// Current user session info (safe, no secrets)
app.get('/api/me', async (req: Request, res: Response) => {
  const user = await getSessionUser(req);
  res.json({ user });
});

// Categorized projects with server-computed access flags
app.get('/api/projects', async (req: Request, res: Response) => {
  if (!isDbConfigured()) {
    res.status(503).json({ error: 'Database not configured.' });
    return;
  }
  const user = await getSessionUser(req);
  const pool = getDbPool();
  const [rows] = await pool.query('SELECT * FROM `projects` ORDER BY category ASC, id ASC');
  const projects = rows as {
    id: string;
    slug: string;
    name: string;
    subtitle: string;
    category: string;
    organization: string | null;
    access_policy: string;
    route: string;
    thumbnail: string | null;
    summary: string | null;
  }[];

  const enriched = await Promise.all(
    projects.map(async (p) => {
      const perms = user ? await getUserProjectPermissions(user, p.id, p.category) : [];
      const authorized = perms.includes('VIEW');
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        subtitle: p.subtitle,
        category: p.category,
        organization: p.organization,
        accessPolicy: p.access_policy,
        route: p.route,
        thumbnail: p.thumbnail,
        // Never leak confidential architectural summaries to unauthorized visitors
        summary: p.category === 'DEMO' || authorized ? p.summary : 'Restricted institutional project. Explicit administrator authorization required.',
        authorized,
        permissions: perms,
      };
    })
  );

  res.json({ projects: enriched });
});

// Server-side authorization gate for a specific project viewer route
app.get('/api/projects/:slug/check-access', async (req: Request, res: Response) => {
  if (!isDbConfigured()) {
    res.status(503).json({ allowed: false, reason: 'db_unconfigured' });
    return;
  }
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ allowed: false, reason: 'unauthenticated' });
    return;
  }
  const pool = getDbPool();
  const [rows] = await pool.query('SELECT id, slug, name, category, organization FROM `projects` WHERE slug = ?', [
    req.params.slug,
  ]);
  const list = rows as { id: string; slug: string; name: string; category: string; organization: string | null }[];
  if (list.length === 0) {
    res.status(404).json({ allowed: false, reason: 'not_found' });
    return;
  }
  const proj = list[0];
  const permissions = await getUserProjectPermissions(user, proj.id, proj.category);
  const allowed = permissions.includes('VIEW');

  res.status(allowed ? 200 : 403).json({
    allowed,
    project: { id: proj.id, slug: proj.slug, name: proj.name, category: proj.category, organization: proj.organization },
    permissions,
    reason: allowed ? 'authorized' : 'missing_permission',
  });
});

// Protected private asset endpoint (never publicly cached!)
app.get('/api/assets/:slug/{*splat}', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  if (!isDbConfigured()) {
    res.status(503).json({ error: 'Database not configured.' });
    return;
  }
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const slug = String(req.params.slug || '');
  const splat = (req.params as Record<string, string | string[]>).splat;
  const relPath = Array.isArray(splat) ? splat.join('/') : String(splat || '');
  if (!relPath || relPath.includes('..') || path.isAbsolute(relPath)) {
    res.status(400).json({ error: 'Invalid asset path.' });
    return;
  }

  const pool = getDbPool();
  const [rows] = await pool.query('SELECT id, category FROM `projects` WHERE slug = ?', [slug]);
  const list = rows as { id: string; category: string }[];
  if (list.length === 0) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  const permissions = await getUserProjectPermissions(user, list[0].id, list[0].category);
  if (!permissions.includes('VIEW')) {
    await logAudit(user, 'ASSET_ACCESS_DENIED', 'project', list[0].id, { relPath }, req);
    res.status(403).json({ error: 'Forbidden: project authorization required.' });
    return;
  }

  const fullPath = path.resolve(PRIVATE_ASSETS_DIR, slug, relPath);
  const expectedBase = path.resolve(PRIVATE_ASSETS_DIR, slug) + path.sep;
  if (!fullPath.startsWith(expectedBase) || !fs.existsSync(fullPath)) {
    res.status(404).json({ error: 'Asset not found.' });
    return;
  }
  res.sendFile(fullPath);
});

// Authenticated user submits an access request for a restricted institutional project
app.post('/api/access-requests', async (req: Request, res: Response) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const projectId = String(req.body?.projectId || 'VMK-ARCH-002').trim();
  const name = String(req.body?.name || user.name || '').trim();
  const reason = String(req.body?.reason || '').trim();
  if (!name || reason.length < 10) {
    res.status(400).json({ error: 'Please provide your name and a brief reason (at least 10 characters).' });
    return;
  }

  const pool = getDbPool();
  const [existingRows] = await pool.query(
    `SELECT id, status FROM \`access_requests\` WHERE user_id = ? AND project_id = ? AND status = 'PENDING'`,
    [user.id, projectId]
  );
  if ((existingRows as { id: string }[]).length > 0) {
    res.status(409).json({ error: 'You already have a pending access request for this project.' });
    return;
  }

  const id = crypto.randomUUID();
  await pool.query(
    `INSERT INTO \`access_requests\` (id, user_id, project_id, requester_name, requester_email, reason, status)
     VALUES (?, ?, ?, ?, ?, ?, 'PENDING')`,
    [id, user.id, projectId, name, user.email, reason]
  );
  await logAudit(user, 'ACCESS_REQUEST_CREATED', 'project', projectId, { requestId: id }, req);

  // Notify Administrator (ADMIN_EMAIL) immediately via Resend
  let adminNotified = false;
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim();
  if (resendClient && isEnvSet(adminEmail)) {
    const [pRows] = await pool.query('SELECT name FROM `projects` WHERE id = ?', [projectId]);
    const projName = (pRows as { name: string }[])[0]?.name || projectId;
    const baseUrl = getAppBaseUrl(req);
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'VMAKITEC ArchViz <archviz@vmakitec.tech>';
    const { error } = await resendClient.emails.send({
      from: fromEmail,
      to: [adminEmail],
      subject: `New Access Request: ${name} → ${projName}`,
      html: buildAdminRequestNotifyHtml({
        requesterName: name,
        requesterEmail: user.email,
        projectName: projName,
        projectId,
        reason,
        adminUrl: `${baseUrl}/admin`,
      }),
    });
    adminNotified = !error;
    if (error) console.error('[Resend Admin Notify Error]', error.message);
  }

  res.status(201).json({ id, status: 'PENDING', adminNotified });
});

// Public endpoint: Allows ADMIN_EMAIL to receive a secure one-time password setup link
app.post('/api/auth-ext/admin-send-setup', async (req: Request, res: Response) => {
  if (!isDbConfigured()) {
    res.status(503).json({ error: 'Database not configured.' });
    return;
  }
  const email = String(req.body?.email || '').trim().toLowerCase();
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (!email || !adminEmail || email !== adminEmail) {
    // Generic message prevents account enumeration
    res.json({ ok: true, message: 'If this matches the authorized administrator email, a setup link has been sent.' });
    return;
  }
  const pool = getDbPool();
  const [rows] = await pool.query('SELECT id, name, email FROM `user` WHERE LOWER(email) = ?', [adminEmail]);
  const list = rows as { id: string; name: string; email: string }[];
  if (list.length > 0) {
    await createAndSendActivationLink({
      userId: list[0].id,
      email: list[0].email,
      userName: list[0].name || 'Administrator',
      projectId: null,
      projectName: 'VMAKITEC ArchViz Admin Console',
      baseUrl: getAppBaseUrl(req),
      isAdminSetup: true,
    });
  }
  res.json({ ok: true, message: 'If this matches the authorized administrator email, a setup link has been sent.' });
});

// Public endpoint: Activate account & set password using single-use 24h token
app.post('/api/auth-ext/activate', async (req: Request, res: Response) => {
  if (!isDbConfigured()) {
    res.status(503).json({ error: 'Database not configured.' });
    return;
  }
  const rawToken = String(req.body?.token || '').trim();
  const password = String(req.body?.password || '');
  if (!rawToken || password.length < 8) {
    res.status(400).json({ error: 'Invalid link or password shorter than 8 characters.' });
    return;
  }

  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const pool = getDbPool();
  const [rows] = await pool.query(
    'SELECT * FROM `activation_tokens` WHERE token_hash = ? LIMIT 1',
    [tokenHash]
  );
  const list = rows as {
    id: string;
    user_id: string;
    email: string;
    project_id: string | null;
    expiresAt: string;
    usedAt: string | null;
  }[];
  if (list.length === 0) {
    res.status(400).json({ error: 'Activation link is invalid or has expired.' });
    return;
  }
  const tok = list[0];
  if (tok.usedAt) {
    res.status(400).json({ error: 'This activation link has already been used.' });
    return;
  }
  if (new Date(tok.expiresAt).getTime() < Date.now()) {
    res.status(400).json({ error: 'This activation link has expired. Ask the administrator to resend it.' });
    return;
  }

  const hashed = await hashPassword(password);
  const [existingAcc] = await pool.query(
    `SELECT id FROM \`account\` WHERE userId = ? AND providerId = 'credential' LIMIT 1`,
    [tok.user_id]
  );
  if ((existingAcc as { id: string }[]).length > 0) {
    await pool.query(
      `UPDATE \`account\` SET password = ?, updatedAt = CURRENT_TIMESTAMP(3) WHERE userId = ? AND providerId = 'credential'`,
      [hashed, tok.user_id]
    );
  } else {
    await pool.query(
      `INSERT INTO \`account\` (id, accountId, providerId, userId, password) VALUES (?, ?, 'credential', ?, ?)`,
      [crypto.randomUUID(), tok.user_id, tok.user_id, hashed]
    );
  }

  await pool.query('UPDATE `user` SET emailVerified = TRUE WHERE id = ?', [tok.user_id]);
  await pool.query('UPDATE `activation_tokens` SET usedAt = CURRENT_TIMESTAMP(3) WHERE id = ?', [tok.id]);
  await logAudit(
    { id: tok.user_id, name: tok.email, email: tok.email, role: 'user', emailVerified: true },
    'USER_ACTIVATED_PASSWORD',
    'user',
    tok.user_id,
    { projectId: tok.project_id },
    req
  );

  res.json({
    ok: true,
    email: tok.email,
    redirectTo: tok.project_id === 'VMK-ARCH-002' ? '/projects/temple-ticket-counter' : '/dashboard',
  });
});

app.get('/api/access-requests/mine', async (req: Request, res: Response) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const pool = getDbPool();
  const [rows] = await pool.query(
    `SELECT ar.*, p.name AS project_name, p.organization
     FROM \`access_requests\` ar
     LEFT JOIN \`projects\` p ON p.id = ar.project_id
     WHERE ar.user_id = ?
     ORDER BY ar.createdAt DESC`,
    [user.id]
  );
  res.json({ requests: rows });
});

// ======================== ADMIN-ONLY ENDPOINTS ========================
async function requireAdmin(req: Request, res: Response): Promise<SessionUser | null> {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return null;
  }
  if (user.role !== 'admin') {
    await logAudit(user, 'ADMIN_ACCESS_DENIED', 'route', req.path, {}, req);
    res.status(403).json({ error: 'Administrator privileges required.' });
    return null;
  }
  return user;
}

app.get('/api/admin/overview', async (req: Request, res: Response) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const pool = getDbPool();
  const [[uCnt]] = (await pool.query('SELECT COUNT(*) AS count FROM `user`')) as [{ count: number }[], unknown];
  const [[pCnt]] = (await pool.query('SELECT COUNT(*) AS count FROM `projects`')) as [{ count: number }[], unknown];
  const [[arCnt]] = (await pool.query("SELECT COUNT(*) AS count FROM `access_requests` WHERE status = 'PENDING'")) as [{ count: number }[], unknown];
  const [[paCnt]] = (await pool.query('SELECT COUNT(*) AS count FROM `project_access` WHERE revoked_at IS NULL')) as [{ count: number }[], unknown];
  res.json({
    users: uCnt.count,
    projects: pCnt.count,
    pendingRequests: arCnt.count,
    activeGrants: paCnt.count,
  });
});

app.get('/api/admin/users', async (req: Request, res: Response) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const q = String(req.query.q || '').trim().toLowerCase();
  const pool = getDbPool();
  const [rows] = q
    ? await pool.query(
        'SELECT id, name, email, emailVerified, role, createdAt FROM `user` WHERE LOWER(email) LIKE ? ORDER BY createdAt DESC LIMIT 100',
        [`%${q}%`]
      )
    : await pool.query('SELECT id, name, email, emailVerified, role, createdAt FROM `user` ORDER BY createdAt DESC LIMIT 100');
  res.json({ users: rows });
});

app.get('/api/admin/projects', async (req: Request, res: Response) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const pool = getDbPool();
  const [rows] = await pool.query('SELECT * FROM `projects` ORDER BY category ASC, id ASC');
  res.json({ projects: rows });
});

app.get('/api/admin/access-requests', async (req: Request, res: Response) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const pool = getDbPool();
  const [rows] = await pool.query(
    `SELECT ar.*, p.name AS project_name
     FROM \`access_requests\` ar
     LEFT JOIN \`projects\` p ON p.id = ar.project_id
     ORDER BY FIELD(ar.status, 'PENDING', 'APPROVED', 'REJECTED', 'REVOKED'), ar.createdAt DESC`
  );
  res.json({ requests: rows });
});

app.post('/api/admin/access-requests/:id/decide', async (req: Request, res: Response) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const decision = String(req.body?.decision || '').toUpperCase();
  const permissions: string[] = Array.isArray(req.body?.permissions) ? req.body.permissions : ['VIEW'];
  const reviewNote = String(req.body?.reviewNote || '').trim();
  if (decision !== 'APPROVED' && decision !== 'REJECTED') {
    res.status(400).json({ error: 'Decision must be APPROVED or REJECTED.' });
    return;
  }

  const pool = getDbPool();
  const [rows] = await pool.query('SELECT * FROM `access_requests` WHERE id = ?', [req.params.id]);
  const list = rows as { id: string; user_id: string; project_id: string; requester_email: string }[];
  if (list.length === 0) {
    res.status(404).json({ error: 'Access request not found.' });
    return;
  }
  const ar = list[0];

  await pool.query(
    `UPDATE \`access_requests\` SET status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP(3), review_note = ? WHERE id = ?`,
    [decision, admin.id, reviewNote || null, ar.id]
  );

  let activationEmailSent = false;
  if (decision === 'APPROVED') {
    const allowedPerms = ['VIEW', 'EDIT', 'EXPORT', 'MANAGE'];
    for (const p of permissions) {
      if (!allowedPerms.includes(p)) continue;
      await pool.query(
        `INSERT INTO \`project_access\` (id, user_id, project_id, permission, granted_by, revoked_at)
         VALUES (?, ?, ?, ?, ?, NULL)
         ON DUPLICATE KEY UPDATE revoked_at = NULL, granted_by = VALUES(granted_by), granted_at = CURRENT_TIMESTAMP(3)`,
        [crypto.randomUUID(), ar.user_id, ar.project_id, p, admin.id]
      );
    }

    const [pRows] = await pool.query('SELECT name FROM `projects` WHERE id = ?', [ar.project_id]);
    const projName = (pRows as { name: string }[])[0]?.name || ar.project_id;
    const [uRows] = await pool.query('SELECT name FROM `user` WHERE id = ?', [ar.user_id]);
    const uName = (uRows as { name: string }[])[0]?.name || ar.requester_email;
    activationEmailSent = await createAndSendActivationLink({
      userId: ar.user_id,
      email: ar.requester_email,
      userName: uName,
      projectId: ar.project_id,
      projectName: projName,
      baseUrl: getAppBaseUrl(req),
    });
  }

  await logAudit(admin, `ACCESS_REQUEST_${decision}`, 'access_request', ar.id, {
    targetUser: ar.requester_email,
    projectId: ar.project_id,
    permissions: decision === 'APPROVED' ? permissions : [],
    activationEmailSent,
  }, req);
  res.json({ ok: true, status: decision, activationEmailSent });
});

app.post('/api/admin/access-requests/:id/resend-activation', async (req: Request, res: Response) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const pool = getDbPool();
  const [rows] = await pool.query('SELECT * FROM `access_requests` WHERE id = ?', [req.params.id]);
  const list = rows as { id: string; user_id: string; project_id: string; requester_email: string; requester_name: string }[];
  if (list.length === 0) {
    res.status(404).json({ error: 'Request not found.' });
    return;
  }
  const ar = list[0];
  const [pRows] = await pool.query('SELECT name FROM `projects` WHERE id = ?', [ar.project_id]);
  const projName = (pRows as { name: string }[])[0]?.name || ar.project_id;
  const sent = await createAndSendActivationLink({
    userId: ar.user_id,
    email: ar.requester_email,
    userName: ar.requester_name,
    projectId: ar.project_id,
    projectName: projName,
    baseUrl: getAppBaseUrl(req),
  });
  await logAudit(admin, 'ACTIVATION_EMAIL_RESENT', 'access_request', ar.id, { targetUser: ar.requester_email, sent }, req);
  res.json({ ok: sent });
});

app.get('/api/admin/permissions', async (req: Request, res: Response) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const pool = getDbPool();
  const [rows] = await pool.query(
    `SELECT pa.*, u.email AS user_email, u.name AS user_name, p.name AS project_name
     FROM \`project_access\` pa
     JOIN \`user\` u ON u.id = pa.user_id
     JOIN \`projects\` p ON p.id = pa.project_id
     WHERE pa.revoked_at IS NULL
     ORDER BY pa.granted_at DESC`
  );
  res.json({ permissions: rows });
});

app.post('/api/admin/permissions/revoke', async (req: Request, res: Response) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const userId = String(req.body?.userId || '');
  const projectId = String(req.body?.projectId || '');
  const pool = getDbPool();
  await pool.query(
    `UPDATE \`project_access\` SET revoked_at = CURRENT_TIMESTAMP(3) WHERE user_id = ? AND project_id = ? AND revoked_at IS NULL`,
    [userId, projectId]
  );
  await pool.query(
    `UPDATE \`access_requests\` SET status = 'REVOKED' WHERE user_id = ? AND project_id = ? AND status = 'APPROVED'`,
    [userId, projectId]
  );
  await logAudit(admin, 'PROJECT_PERMISSION_REVOKED', 'project', projectId, { userId }, req);
  res.json({ ok: true });
});

app.patch('/api/admin/users/:id/role', async (req: Request, res: Response) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const targetUserId = req.params.id;
  const newRole = String(req.body?.role || '');
  if (targetUserId === admin.id) {
    res.status(400).json({ error: 'Administrators cannot modify their own role.' });
    return;
  }
  if (newRole !== 'user' && newRole !== 'admin') {
    res.status(400).json({ error: 'Role must be user or admin.' });
    return;
  }
  const pool = getDbPool();
  await pool.query('UPDATE `user` SET role = ? WHERE id = ?', [newRole, targetUserId]);
  await logAudit(admin, 'USER_ROLE_CHANGED', 'user', targetUserId, { newRole }, req);
  res.json({ ok: true });
});

app.get('/api/admin/audit-logs', async (req: Request, res: Response) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const pool = getDbPool();
  const [rows] = await pool.query('SELECT * FROM `audit_logs` ORDER BY createdAt DESC LIMIT 150');
  res.json({ logs: rows });
});

// ======================== PHASE 6 — PRIVATE STUDIO WORKSPACES (RBAC) ========================
app.get('/api/studio/workspaces', async (req: Request, res: Response) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const pool = getDbPool();
  const [rows] =
    user.role === 'admin'
      ? await pool.query('SELECT id, owner_user_id, name, project_id, is_private, createdAt, updatedAt FROM `studio_workspaces` ORDER BY updatedAt DESC')
      : await pool.query(
          'SELECT id, owner_user_id, name, project_id, is_private, createdAt, updatedAt FROM `studio_workspaces` WHERE owner_user_id = ? ORDER BY updatedAt DESC',
          [user.id]
        );
  res.json({ workspaces: rows });
});

app.get('/api/studio/workspaces/:id', async (req: Request, res: Response) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const pool = getDbPool();
  const [rows] = await pool.query('SELECT * FROM `studio_workspaces` WHERE id = ? LIMIT 1', [req.params.id]);
  const list = rows as { id: string; owner_user_id: string; is_private: number; model_json: string; name: string }[];
  if (list.length === 0) {
    res.status(404).json({ error: 'Workspace not found.' });
    return;
  }
  const ws = list[0];
  const decision = evaluateWorkspaceAccess(user, { id: ws.id, owner_user_id: ws.owner_user_id, is_private: Boolean(ws.is_private) });
  if (!decision.allowed) {
    await logAudit(user, 'WORKSPACE_ACCESS_DENIED', 'studio_workspace', ws.id, { reason: decision.reason }, req);
    res.status(decision.status).json({ error: 'Forbidden: you do not have access to this private workspace.' });
    return;
  }
  res.json({ workspace: { ...ws, model: JSON.parse(ws.model_json) } });
});

app.post('/api/studio/workspaces/:id/exports', async (req: Request, res: Response) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const pool = getDbPool();
  const [rows] = await pool.query('SELECT id, owner_user_id, is_private FROM `studio_workspaces` WHERE id = ? LIMIT 1', [req.params.id]);
  const list = rows as { id: string; owner_user_id: string; is_private: number }[];
  if (list.length === 0) {
    res.status(404).json({ error: 'Workspace not found.' });
    return;
  }
  const decision = evaluateWorkspaceAccess(user, {
    id: list[0].id,
    owner_user_id: list[0].owner_user_id,
    is_private: Boolean(list[0].is_private),
  });
  if (!decision.allowed) {
    res.status(decision.status).json({ error: 'Forbidden: cannot record export for another user workspace.' });
    return;
  }
  const id = crypto.randomUUID();
  const format = String(req.body?.format || 'unknown').slice(0, 32);
  const category = String(req.body?.category || 'mesh').slice(0, 32);
  const sizeBytes = Number(req.body?.sizeBytes || 0);
  const sha256 = req.body?.sha256 ? String(req.body.sha256).slice(0, 64) : null;
  await pool.query(
    `INSERT INTO \`studio_export_history\` (id, workspace_id, user_id, format, category, size_bytes, sha256) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, req.params.id, user.id, format, category, sizeBytes, sha256]
  );
  res.status(201).json({ id, format, category, sizeBytes, sha256 });
});

// Export Express app for Vercel Serverless Function (`api/index.ts`)
export default app;

// Start standalone HTTP listener when executed directly (local dev)
const isVercel = Boolean(process.env.VERCEL);
if (!isVercel && process.argv[1]?.includes('server')) {
  app.listen(PORT, () => {
    console.log(`VMAKITEC ArchViz Auth & RBAC API listening on http://localhost:${PORT}`);
  });
}
