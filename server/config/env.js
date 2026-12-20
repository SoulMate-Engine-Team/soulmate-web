// Central place for configuration. Every secret comes from environment variables (.env locally).
require('dotenv').config({ quiet: true });

const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}

module.exports = {
  isProduction,
  port: Number(process.env.PORT) || 5000,
  databaseUrl: process.env.DATABASE_URL || 'postgres://soulmate:soulmate@localhost:5432/soulmate',
  databaseSsl: process.env.DATABASE_SSL === 'true',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // Comma-separated list of allowed frontend origins
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
    // Optional regex for extra allowed origins, e.g. Vercel preview deployments
  clientUrlPattern: process.env.CLIENT_URL_PATTERN ? new RegExp(process.env.CLIENT_URL_PATTERN) : null,
  github: {
    apiUrl: process.env.GITHUB_API_URL || 'https://api.github.com',
    repo: process.env.GITHUB_REPO || '', // "owner/name" of the engine repository
    token: process.env.GITHUB_TOKEN || '',
    // 'releases' = GitHub Releases only, 'commits' = default-branch commits,
    // 'auto' = releases, falling back to commits when the repo has no releases yet
    mode: process.env.GITHUB_SYNC_MODE || 'auto',
    intervalMinutes: Number(process.env.GITHUB_SYNC_INTERVAL_MINUTES ?? 60),
    webhookSecret: process.env.GITHUB_WEBHOOK_SECRET || ''
  }
};
