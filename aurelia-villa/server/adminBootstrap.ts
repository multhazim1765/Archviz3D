import crypto from 'node:crypto';
import { getDbPool, isDbConfigured, isEnvSet } from './db.js';

/**
 * Secure initial administrator bootstrap CLI.
 * Reads ADMIN_EMAIL from .env.local (never hardcoded credentials).
 * Run after signing in once via Email OTP: npm run admin:setup
 */
async function bootstrapAdmin() {
  if (!isDbConfigured()) {
    throw new Error('TiDB Cloud database is not configured in .env.local.');
  }
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (!isEnvSet(adminEmail) || !adminEmail.includes('@')) {
    throw new Error('Please set a valid ADMIN_EMAIL in .env.local before running admin setup.');
  }

  const pool = getDbPool();
  const [rows] = await pool.query('SELECT id, email, role FROM `user` WHERE LOWER(email) = ?', [
    adminEmail,
  ]);
  const users = rows as { id: string; email: string; role: string }[];
  if (users.length === 0) {
    console.log(
      `No user found yet for ${adminEmail}. Please sign in once via Email OTP on the login page, then re-run this script.`
    );
    return;
  }

  const target = users[0];
  if (target.role === 'admin') {
    console.log(`${target.email} is already an administrator.`);
    return;
  }

  await pool.query('UPDATE `user` SET role = ? WHERE id = ?', ['admin', target.id]);
  await pool.query(
    `INSERT INTO \`audit_logs\` (id, actor_user_id, actor_email, action, target_type, target_id, details)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      crypto.randomUUID(),
      target.id,
      target.email,
      'ADMIN_BOOTSTRAP',
      'user',
      target.id,
      JSON.stringify({ previousRole: target.role, newRole: 'admin' }),
    ]
  );

  console.log(`Promoted ${target.email} to administrator successfully.`);
}

bootstrapAdmin()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Admin bootstrap failed:', err.message);
    process.exit(1);
  });
