import { getDbPool, isDbConfigured } from './db.js';

const SCHEMA_STATEMENTS = [
  // Better Auth core tables (MySQL / TiDB compatible)
  `CREATE TABLE IF NOT EXISTS \`user\` (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    emailVerified BOOLEAN NOT NULL DEFAULT FALSE,
    image TEXT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'user',
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
  )`,
  `CREATE TABLE IF NOT EXISTS \`session\` (
    id VARCHAR(64) PRIMARY KEY,
    expiresAt DATETIME(3) NOT NULL,
    token VARCHAR(255) NOT NULL UNIQUE,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    ipAddress VARCHAR(64) NULL,
    userAgent TEXT NULL,
    userId VARCHAR(64) NOT NULL,
    INDEX idx_session_user (userId)
  )`,
  `CREATE TABLE IF NOT EXISTS \`account\` (
    id VARCHAR(64) PRIMARY KEY,
    accountId VARCHAR(255) NOT NULL,
    providerId VARCHAR(100) NOT NULL,
    userId VARCHAR(64) NOT NULL,
    accessToken TEXT NULL,
    refreshToken TEXT NULL,
    idToken TEXT NULL,
    accessTokenExpiresAt DATETIME(3) NULL,
    refreshTokenExpiresAt DATETIME(3) NULL,
    scope TEXT NULL,
    password TEXT NULL,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX idx_account_user (userId)
  )`,
  `CREATE TABLE IF NOT EXISTS \`verification\` (
    id VARCHAR(64) PRIMARY KEY,
    identifier VARCHAR(255) NOT NULL,
    value TEXT NOT NULL,
    expiresAt DATETIME(3) NOT NULL,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX idx_verification_identifier (identifier)
  )`,

  // VMAKITEC ArchViz application tables
  `CREATE TABLE IF NOT EXISTS \`projects\` (
    id VARCHAR(64) PRIMARY KEY,
    slug VARCHAR(120) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    subtitle VARCHAR(255) NOT NULL,
    category VARCHAR(32) NOT NULL,
    organization VARCHAR(120) NULL,
    access_policy VARCHAR(32) NOT NULL DEFAULT 'DEMO_AUTH',
    route VARCHAR(255) NOT NULL,
    thumbnail VARCHAR(255) NULL,
    summary TEXT NULL,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
  )`,
  `CREATE TABLE IF NOT EXISTS \`project_access\` (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    project_id VARCHAR(64) NOT NULL,
    permission VARCHAR(32) NOT NULL,
    granted_by VARCHAR(64) NULL,
    granted_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    revoked_at DATETIME(3) NULL,
    UNIQUE KEY uq_user_project_perm (user_id, project_id, permission),
    INDEX idx_pa_user (user_id),
    INDEX idx_pa_project (project_id)
  )`,
  `CREATE TABLE IF NOT EXISTS \`access_requests\` (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    project_id VARCHAR(64) NOT NULL,
    requester_name VARCHAR(255) NOT NULL,
    requester_email VARCHAR(255) NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    reviewed_by VARCHAR(64) NULL,
    reviewed_at DATETIME(3) NULL,
    review_note TEXT NULL,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX idx_ar_user (user_id),
    INDEX idx_ar_status (status)
  )`,
  `CREATE TABLE IF NOT EXISTS \`audit_logs\` (
    id VARCHAR(64) PRIMARY KEY,
    actor_user_id VARCHAR(64) NULL,
    actor_email VARCHAR(255) NULL,
    action VARCHAR(120) NOT NULL,
    target_type VARCHAR(64) NULL,
    target_id VARCHAR(120) NULL,
    details TEXT NULL,
    ip_address VARCHAR(64) NULL,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_audit_action (action),
    INDEX idx_audit_created (createdAt)
  )`,
  `CREATE TABLE IF NOT EXISTS \`activation_tokens\` (
    id VARCHAR(64) PRIMARY KEY,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    user_id VARCHAR(64) NOT NULL,
    email VARCHAR(255) NOT NULL,
    project_id VARCHAR(64) NULL,
    expiresAt DATETIME(3) NOT NULL,
    usedAt DATETIME(3) NULL,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_act_user (user_id)
  )`,

  // Phase 6 — Private AI Studio Workspaces, Versions & Export History (additive only)
  `CREATE TABLE IF NOT EXISTS \`studio_workspaces\` (
    id VARCHAR(64) PRIMARY KEY,
    owner_user_id VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    project_id VARCHAR(120) NULL,
    model_json LONGTEXT NOT NULL,
    source_storage_key VARCHAR(255) NULL,
    is_private BOOLEAN NOT NULL DEFAULT TRUE,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX idx_sw_owner (owner_user_id)
  )`,
  `CREATE TABLE IF NOT EXISTS \`studio_versions\` (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL,
    owner_user_id VARCHAR(64) NOT NULL,
    label VARCHAR(255) NOT NULL,
    model_json LONGTEXT NOT NULL,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_sv_ws (workspace_id)
  )`,
  `CREATE TABLE IF NOT EXISTS \`studio_export_history\` (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    format VARCHAR(32) NOT NULL,
    category VARCHAR(32) NOT NULL,
    size_bytes INT NOT NULL DEFAULT 0,
    sha256 VARCHAR(64) NULL,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_seh_ws (workspace_id),
    INDEX idx_seh_user (user_id)
  )`,
];

const SEED_PROJECTS = [
  {
    id: 'VMK-VILLA-001',
    slug: 'aurelia-villa',
    name: 'The Aurelia Villa',
    subtitle: '4BHK Modern Luxury Duplex',
    category: 'DEMO',
    organization: 'VMAKITEC',
    access_policy: 'DEMO_AUTH',
    route: '/projects/aurelia-villa',
    thumbnail: '/showcase/aurelia-preview.png',
    summary:
      'Contemporary 4BHK duplex villa on a 50′ × 70′ east-facing plot featuring a double-height living room, luxury vehicles, internal dog-legged staircase, and walkable roof terrace.',
  },
  {
    id: 'VMK-HOME-003',
    slug: 'solaris-residence',
    name: 'The Solaris Residence',
    subtitle: 'Contemporary Duplex & 2BHK Upper Suite',
    category: 'DEMO',
    organization: 'VMAKITEC',
    access_policy: 'DEMO_AUTH',
    route: '/solaris',
    thumbnail: '/showcase/solaris-preview.jpg',
    summary:
      'Sunlit 35′-5″ × 49′-9″ contemporary residence featuring a double-height dining hall with skylight, side garden strip, portico car parking, and a 2BHK upper floor.',
  },
  {
    id: 'VMK-ARCH-002',
    slug: 'temple-ticket-counter',
    name: 'Temple Ticket Counter',
    subtitle: 'Institutional Architectural Workspace',
    category: 'INSTITUTIONAL',
    organization: 'CUBE',
    access_policy: 'RESTRICTED',
    route: '/projects/temple-ticket-counter',
    thumbnail: '/showcase/institutional-locked.svg',
    summary:
      'Restricted institutional architectural visualization workspace requiring explicit administrator authorization.',
  },
];

export async function runMigrationsAndSeed(): Promise<void> {
  if (!isDbConfigured()) {
    throw new Error('TiDB Cloud environment variables are not configured in .env.local.');
  }
  const pool = getDbPool();
  for (const stmt of SCHEMA_STATEMENTS) {
    await pool.query(stmt);
  }
  for (const p of SEED_PROJECTS) {
    await pool.query(
      `INSERT INTO \`projects\` (id, slug, name, subtitle, category, organization, access_policy, route, thumbnail, summary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         subtitle = VALUES(subtitle),
         category = VALUES(category),
         organization = VALUES(organization),
         access_policy = VALUES(access_policy),
         route = VALUES(route),
         summary = VALUES(summary)`,
      [p.id, p.slug, p.name, p.subtitle, p.category, p.organization, p.access_policy, p.route, p.thumbnail, p.summary]
    );
  }
  console.log('Migrations complete and 3 projects seeded idempotently.');
}

// Allow running directly: npx tsx server/migrations.ts
const isDirectRun = process.argv[1]?.includes('migrations');
if (isDirectRun) {
  runMigrationsAndSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Migration failed:', err.message);
      process.exit(1);
    });
}
