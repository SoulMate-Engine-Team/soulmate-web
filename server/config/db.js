const { Pool } = require('pg');
const env = require('./env');

const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: env.databaseSsl ? { rejectUnauthorized: false } : false,
  max: 10
});

pool.on('error', (err) => console.error('Unexpected PostgreSQL error', err));

// Small helper so models can write: const { rows } = await db.query(sql, params)
const query = (text, params) => pool.query(text, params);

// Runs fn inside a transaction; fn receives a client with .query()
async function transaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, transaction };
