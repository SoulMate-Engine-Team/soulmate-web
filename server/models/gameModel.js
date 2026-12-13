const db = require('../config/db');
const Module = require('./moduleModel');

const PUBLIC_STATUSES = ['approved', 'featured'];

const toGame = (r) => ({
  id: r.id,
  title: r.title,
  tagline: r.tagline,
  description: r.description,
  coverUrl: r.cover_image_id ? `/api/images/${r.cover_image_id}` : r.cover_image_url,
  coverImageId: r.cover_image_id,
  coverImageUrl: r.cover_image_url,
  githubUrl: r.github_url,
  windowsUrl: r.windows_url,
  linuxUrl: r.linux_url,
  videoUrl: r.video_url,
  version: r.version,
  status: r.status,
  rejectionReason: r.rejection_reason,
  isOfficial: r.is_official,
  downloadCount: r.download_count,
  viewCount: r.view_count,
  modules: r.modules || [],
  rating: r.avg_rating ? Number(Number(r.avg_rating).toFixed(2)) : 0,
  reviewCount: r.review_count || 0,
  isFavorited: Boolean(r.is_favorited),
  author: { id: r.author_id, username: r.username, displayName: r.display_name },
  createdAt: r.created_at,
  updatedAt: r.updated_at
});

// $1 is always the current user id (or null) so is_favorited can be computed in the same query
const BASE_SELECT = `
  SELECT g.*, u.username, u.display_name,
         r.avg_rating, COALESCE(r.review_count, 0) AS review_count,
         ARRAY(SELECT em.slug FROM game_modules gm JOIN engine_modules em ON em.id = gm.module_id
               WHERE gm.game_id = g.id ORDER BY em.name) AS modules,
         EXISTS(SELECT 1 FROM favorites f WHERE f.game_id = g.id AND f.user_id = $1) AS is_favorited
  FROM games g
  JOIN users u ON u.id = g.author_id
  LEFT JOIN (SELECT game_id, avg(rating) AS avg_rating, count(*)::int AS review_count
             FROM reviews GROUP BY game_id) r ON r.game_id = g.id`;

const SORTS = {
  featured: `(g.status = 'featured') DESC, g.is_official DESC, g.download_count DESC`,
  downloads: 'g.download_count DESC, g.id DESC',
  rating: 'r.avg_rating DESC NULLS LAST, review_count DESC',
  newest: 'g.created_at DESC',
  title: 'lower(g.title) ASC'
};

async function replaceModules(client, gameId, slugs) {
  const ids = await Module.idsForSlugs(slugs, client);
  await client.query('DELETE FROM game_modules WHERE game_id = $1', [gameId]);
  if (ids.length) {
    await client.query(
      'INSERT INTO game_modules (game_id, module_id) SELECT $1, unnest($2::int[])',
      [gameId, ids]
    );
  }
}

module.exports = {
  PUBLIC_STATUSES,

  /**
   * filters: { search, modules: [slug], official: bool, authorId, statuses: [..], sort, viewerId, limit }
   * modules uses AND logic: a game must use every selected module.
   */
  async list({ search, modules = [], official, authorId, statuses = PUBLIC_STATUSES, sort = 'featured', viewerId = null, limit = 100 } = {}) {
    const params = [viewerId];
    const where = [];
    const add = (v) => {
      params.push(v);
      return `$${params.length}`;
    };

    where.push(`g.status = ANY(${add(statuses)})`);
    if (search) {
      const p = add(`%${search}%`);
      where.push(`(g.title ILIKE ${p} OR g.tagline ILIKE ${p} OR u.display_name ILIKE ${p})`);
    }
    if (modules.length) {
      const p = add(modules);
      where.push(`(SELECT count(*) FROM game_modules gm JOIN engine_modules em ON em.id = gm.module_id
                   WHERE gm.game_id = g.id AND em.slug = ANY(${p})) = ${add(modules.length)}`);
    }
    if (typeof official === 'boolean') where.push(`g.is_official = ${add(official)}`);
    if (authorId) where.push(`g.author_id = ${add(authorId)}`);

    const sql = `${BASE_SELECT} WHERE ${where.join(' AND ')} ORDER BY ${SORTS[sort] || SORTS.featured} LIMIT ${add(limit)}`;
    const { rows } = await db.query(sql, params);
    return rows.map(toGame);
  },

  async findById(id, viewerId = null) {
    const { rows } = await db.query(`${BASE_SELECT} WHERE g.id = $2`, [viewerId, id]);
    return rows[0] ? toGame(rows[0]) : null;
  },

  async create(authorId, data) {
    return db.transaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO games (author_id, title, tagline, description, cover_image_id, cover_image_url,
                            github_url, windows_url, linux_url, video_url, version, status, is_official)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
        [authorId, data.title, data.tagline, data.description, data.coverImageId, data.coverImageUrl,
         data.githubUrl, data.windowsUrl, data.linuxUrl, data.videoUrl, data.version, data.status, data.isOfficial]
      );
      await replaceModules(client, rows[0].id, data.modules);
      return rows[0].id;
    });
  },

  async update(id, data) {
    return db.transaction(async (client) => {
      await client.query(
        `UPDATE games SET title=$2, tagline=$3, description=$4, cover_image_id=$5, cover_image_url=$6,
           github_url=$7, windows_url=$8, linux_url=$9, video_url=$10, version=$11, status=$12,
           is_official=$13, rejection_reason=$14, updated_at=now()
         WHERE id=$1`,
        [id, data.title, data.tagline, data.description, data.coverImageId, data.coverImageUrl,
         data.githubUrl, data.windowsUrl, data.linuxUrl, data.videoUrl, data.version, data.status,
         data.isOfficial, data.rejectionReason ?? null]
      );
      await replaceModules(client, id, data.modules);
    });
  },

  async setStatus(id, status, reason = null) {
    await db.query(
      'UPDATE games SET status = $2, rejection_reason = $3, updated_at = now() WHERE id = $1',
      [id, status, status === 'rejected' ? reason : null]
    );
  },

  async remove(id) {
    await db.query('DELETE FROM games WHERE id = $1', [id]);
  },

  async incrementViews(id) {
    await db.query('UPDATE games SET view_count = view_count + 1 WHERE id = $1', [id]);
  },

  async recordDownload(id, platform) {
    await db.transaction(async (client) => {
      await client.query('INSERT INTO download_events (game_id, platform) VALUES ($1, $2)', [id, platform]);
      await client.query('UPDATE games SET download_count = download_count + 1 WHERE id = $1', [id]);
    });
  },

  async setFavorite(userId, gameId, on) {
    if (on) {
      await db.query(
        'INSERT INTO favorites (user_id, game_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [userId, gameId]
      );
    } else {
      await db.query('DELETE FROM favorites WHERE user_id = $1 AND game_id = $2', [userId, gameId]);
    }
  },

  async favoritesOf(userId) {
    const { rows } = await db.query(
      `${BASE_SELECT} JOIN favorites fav ON fav.game_id = g.id AND fav.user_id = $1
       WHERE g.status = ANY($2) ORDER BY fav.created_at DESC`,
      [userId, PUBLIC_STATUSES]
    );
    return rows.map(toGame);
  },

  async countByStatus() {
    const { rows } = await db.query('SELECT status, count(*)::int AS n FROM games GROUP BY status');
    return Object.fromEntries(rows.map((r) => [r.status, r.n]));
  }
};
