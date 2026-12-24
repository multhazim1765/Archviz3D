import dotenv from 'dotenv';
import path from 'node:path';
import mysql from 'mysql2/promise';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PLACEHOLDER_RE = /^YOUR_/i;

export function isEnvSet(val: string | undefined): boolean {
  return Boolean(val && val.trim().length > 0 && !PLACEHOLDER_RE.test(val.trim()));
}

export function isDbConfigured(): boolean {
  return (
    isEnvSet(process.env.DB_HOST) &&
    isEnvSet(process.env.DB_USER) &&
    isEnvSet(process.env.DB_PASSWORD) &&
    isEnvSet(process.env.DB_NAME)
  );
}

export function isResendConfigured(): boolean {
  return isEnvSet(process.env.RESEND_API_KEY);
}

export function isAuthConfigured(): boolean {
  return isEnvSet(process.env.BETTER_AUTH_SECRET);
}

let _pool: mysql.Pool | null = null;

export function getDbPool(): mysql.Pool {
  if (_pool) return _pool;
  if (!isDbConfigured()) {
    throw new Error('TiDB Cloud database is not configured yet. Please fill in DB_* values in .env.local.');
  }
  const useSsl = (process.env.DB_SSL ?? 'true').toLowerCase() !== 'false';
  _pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 4000),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'vmakitec_archviz',
    ssl: useSsl ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    timezone: 'Z',
  });
  return _pool;
}
