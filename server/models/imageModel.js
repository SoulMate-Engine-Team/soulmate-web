const db = require('../config/db');

module.exports = {
  async create({ ownerId, mimeType, data }) {
    const { rows } = await db.query(
      'INSERT INTO images (owner_id, mime_type, byte_size, data) VALUES ($1, $2, $3, $4) RETURNING id',
      [ownerId, mimeType, data.length, data]
    );
    return rows[0].id;
  },

  async find(id) {
    const { rows } = await db.query('SELECT id, mime_type, data FROM images WHERE id = $1', [id]);
    return rows[0] || null;
  },

  async ownerOf(id) {
    const { rows } = await db.query('SELECT owner_id FROM images WHERE id = $1', [id]);
    return rows[0] ? rows[0].owner_id : undefined;
  }
};
