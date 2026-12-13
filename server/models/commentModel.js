const db = require('../config/db');

const toComment = (r) => ({
  id: r.id,
  tutorialId: r.tutorial_id,
  body: r.body,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  author: { id: r.user_id, username: r.username, displayName: r.display_name, role: r.role },
  tutorial: r.tutorial_title ? { id: r.tutorial_id, title: r.tutorial_title } : undefined
});

const SELECT = `
  SELECT c.*, u.username, u.display_name, u.role, t.title AS tutorial_title
  FROM comments c JOIN users u ON u.id = c.user_id JOIN tutorials t ON t.id = c.tutorial_id`;

module.exports = {
  async listForTutorial(tutorialId) {
    const { rows } = await db.query(`${SELECT} WHERE c.tutorial_id = $1 ORDER BY c.created_at ASC`, [tutorialId]);
    return rows.map(toComment);
  },

  async find(id) {
    const { rows } = await db.query(`${SELECT} WHERE c.id = $1`, [id]);
    return rows[0] ? toComment(rows[0]) : null;
  },

  async create({ tutorialId, userId, body }) {
    const { rows } = await db.query(
      'INSERT INTO comments (tutorial_id, user_id, body) VALUES ($1, $2, $3) RETURNING id',
      [tutorialId, userId, body]
    );
    return rows[0].id;
  },

  async update(id, body) {
    await db.query('UPDATE comments SET body = $2, updated_at = now() WHERE id = $1', [id, body]);
  },

  async remove(id) {
    await db.query('DELETE FROM comments WHERE id = $1', [id]);
  },

  async recent(limit = 50) {
    const { rows } = await db.query(`${SELECT} ORDER BY c.created_at DESC LIMIT $1`, [limit]);
    return rows.map(toComment);
  }
};
