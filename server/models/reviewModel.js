const db = require('../config/db');

const toReview = (r) => ({
  id: r.id,
  gameId: r.game_id,
  rating: r.rating,
  body: r.body,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  author: { id: r.user_id, username: r.username, displayName: r.display_name },
  game: r.game_title ? { id: r.game_id, title: r.game_title } : undefined
});

const SELECT = `
  SELECT rv.*, u.username, u.display_name, g.title AS game_title
  FROM reviews rv JOIN users u ON u.id = rv.user_id JOIN games g ON g.id = rv.game_id`;

module.exports = {
  async listForGame(gameId) {
    const { rows } = await db.query(`${SELECT} WHERE rv.game_id = $1 ORDER BY rv.updated_at DESC`, [gameId]);
    return rows.map(toReview);
  },

  async find(id) {
    const { rows } = await db.query(`${SELECT} WHERE rv.id = $1`, [id]);
    return rows[0] ? toReview(rows[0]) : null;
  },

  // One review per user per game: posting again edits the existing review
  async upsert({ gameId, userId, rating, body }) {
    const { rows } = await db.query(
      `INSERT INTO reviews (game_id, user_id, rating, body) VALUES ($1, $2, $3, $4)
       ON CONFLICT (game_id, user_id)
       DO UPDATE SET rating = EXCLUDED.rating, body = EXCLUDED.body, updated_at = now()
       RETURNING id, (xmax = 0) AS inserted`,
      [gameId, userId, rating, body]
    );
    return { id: rows[0].id, inserted: rows[0].inserted };
  },

  async remove(id) {
    await db.query('DELETE FROM reviews WHERE id = $1', [id]);
  },

  async recent(limit = 50) {
    const { rows } = await db.query(`${SELECT} ORDER BY rv.updated_at DESC LIMIT $1`, [limit]);
    return rows.map(toReview);
  }
};
