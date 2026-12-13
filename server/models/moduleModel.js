const db = require('../config/db');

module.exports = {
  async list() {
    const { rows } = await db.query(
      'SELECT id, slug, name, category, description FROM engine_modules ORDER BY id' // seed order: core first
    );
    return rows;
  },

  // Turns ['RendererModule', 'InputModule'] into module ids, rejecting unknown slugs
  async idsForSlugs(slugs, client = db) {
    if (!slugs || slugs.length === 0) return [];
    const { rows } = await client.query('SELECT id, slug FROM engine_modules WHERE slug = ANY($1)', [slugs]);
    const unknown = slugs.filter((s) => !rows.some((r) => r.slug === s));
    if (unknown.length) {
      const err = new Error(`Unknown engine module: ${unknown.join(', ')}`);
      err.status = 400;
      throw err;
    }
    return rows.map((r) => r.id);
  }
};
