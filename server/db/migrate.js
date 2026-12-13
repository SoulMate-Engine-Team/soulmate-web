// Creates all tables. Pass --reset to drop every table first (destroys data).
const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

const TABLES = [
  'sync_runs', 'changelog_entries', 'comments', 'tutorial_completions', 'bookmarks',
  'tutorial_modules', 'tutorials', 'favorites', 'reviews', 'download_events',
  'game_modules', 'games', 'images', 'engine_modules', 'users'
];

async function migrate({ reset = false } = {}) {
  if (reset) {
    await pool.query(`DROP TABLE IF EXISTS ${TABLES.join(', ')} CASCADE`);
    console.log('Dropped all tables');
  }
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('Schema is up to date');
}

if (require.main === module) {
  migrate({ reset: process.argv.includes('--reset') })
    .then(() => pool.end())
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = migrate;
