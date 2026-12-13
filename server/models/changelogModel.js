const db = require('../config/db');

const toEntry = (r) => ({
  id: r.id,
  version: r.version,
  title: r.title,
  body: r.body,
  releaseDate: r.release_date instanceof Date ? r.release_date.toISOString().slice(0, 10) : r.release_date,
  source: r.source,
  url: r.url,
  isPublished: r.is_published,
  createdAt: r.created_at,
  updatedAt: r.updated_at
});

module.exports = {
  async list({ includeUnpublished = false } = {}) {
    const { rows } = await db.query(
      `SELECT * FROM changelog_entries ${includeUnpublished ? '' : 'WHERE is_published'}
       ORDER BY release_date DESC, id DESC`
    );
    return rows.map(toEntry);
  },

  async find(id) {
    const { rows } = await db.query('SELECT * FROM changelog_entries WHERE id = $1', [id]);
    return rows[0] ? toEntry(rows[0]) : null;
  },

  async create(d, userId) {
    const { rows } = await db.query(
      `INSERT INTO changelog_entries (version, title, body, release_date, is_published, created_by, source)
       VALUES ($1, $2, $3, $4, $5, $6, 'manual') RETURNING *`,
      [d.version, d.title, d.body, d.releaseDate || new Date().toISOString().slice(0, 10), d.isPublished, userId]
    );
    return toEntry(rows[0]);
  },

  async update(id, d) {
    const { rows } = await db.query(
      `UPDATE changelog_entries SET version=$2, title=$3, body=$4, release_date=$5, is_published=$6, updated_at=now()
       WHERE id=$1 RETURNING *`,
      [id, d.version, d.title, d.body, d.releaseDate, d.isPublished]
    );
    return rows[0] ? toEntry(rows[0]) : null;
  },

  async remove(id) {
    await db.query('DELETE FROM changelog_entries WHERE id = $1', [id]);
  },

  /**
   * Insert or refresh an entry that came from GitHub, keyed by external_id.
   * Admin choices (is_published) are kept on refresh.
   */
  async upsertExternal(e) {
    const { rows } = await db.query(
      `INSERT INTO changelog_entries (version, title, body, release_date, source, external_id, url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (external_id) DO UPDATE
         SET version = EXCLUDED.version, title = EXCLUDED.title, body = EXCLUDED.body,
             release_date = EXCLUDED.release_date, url = EXCLUDED.url, updated_at = now()
         WHERE changelog_entries.title IS DISTINCT FROM EXCLUDED.title
            OR changelog_entries.body IS DISTINCT FROM EXCLUDED.body
            OR changelog_entries.version IS DISTINCT FROM EXCLUDED.version
       RETURNING (xmax = 0) AS inserted`,
      [e.version, e.title, e.body, e.releaseDate, e.source, e.externalId, e.url]
    );
    if (!rows[0]) return 'unchanged';
    return rows[0].inserted ? 'added' : 'updated';
  },

  async logSync({ trigger, status, added = 0, updated = 0, message = '' }) {
    await db.query(
      'INSERT INTO sync_runs (trigger, status, added_count, updated_count, message) VALUES ($1, $2, $3, $4, $5)',
      [trigger, status, added, updated, message]
    );
  },

  async recentSyncs(limit = 10) {
    const { rows } = await db.query('SELECT * FROM sync_runs ORDER BY created_at DESC LIMIT $1', [limit]);
    return rows.map((r) => ({
      id: r.id,
      trigger: r.trigger,
      status: r.status,
      added: r.added_count,
      updated: r.updated_count,
      message: r.message,
      createdAt: r.created_at
    }));
  }
};
