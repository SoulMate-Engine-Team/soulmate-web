const db = require('../config/db');

// All analytics queries only count publicly visible games (approved or featured)
const PUBLIC = `g.status IN ('approved', 'featured')`;

module.exports = {
  async totals() {
    const { rows } = await db.query(`
      SELECT
        (SELECT count(*) FROM games g WHERE ${PUBLIC})::int AS games,
        (SELECT count(*) FROM games g WHERE ${PUBLIC} AND NOT g.is_official)::int AS community_games,
        (SELECT count(*) FROM tutorials)::int AS tutorials,
        (SELECT count(*) FROM users)::int AS developers,
        (SELECT COALESCE(sum(download_count), 0) FROM games g WHERE ${PUBLIC})::int AS downloads,
        (SELECT count(*) FROM reviews)::int AS reviews,
        (SELECT count(*) FROM tutorial_completions)::int AS completions`);
    const r = rows[0];
    return {
      games: r.games,
      communityGames: r.community_games,
      tutorials: r.tutorials,
      developers: r.developers,
      downloads: r.downloads,
      reviews: r.reviews,
      completions: r.completions
    };
  },

  async topDownloads(limit = 8) {
    const { rows } = await db.query(
      `SELECT g.id, g.title, g.is_official, g.download_count,
         (SELECT count(*) FROM download_events d WHERE d.game_id = g.id AND d.platform = 'windows')::int AS windows,
         (SELECT count(*) FROM download_events d WHERE d.game_id = g.id AND d.platform = 'linux')::int AS linux
       FROM games g WHERE ${PUBLIC} ORDER BY g.download_count DESC LIMIT $1`,
      [limit]
    );
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      isOfficial: r.is_official,
      downloads: r.download_count,
      windows: r.windows,
      linux: r.linux
    }));
  },

  // scope 'community' excludes the team's official demos
  async moduleUsage(scope = 'community') {
    const { rows } = await db.query(
      `SELECT em.slug, em.name, em.category, count(g.id)::int AS games
       FROM engine_modules em
       LEFT JOIN game_modules gm ON gm.module_id = em.id
       LEFT JOIN games g ON g.id = gm.game_id AND ${PUBLIC} ${scope === 'community' ? 'AND NOT g.is_official' : ''}
       GROUP BY em.id ORDER BY games DESC, em.name`
    );
    return rows.map((r) => ({ module: r.slug, name: r.name, category: r.category, games: r.games }));
  },

  async tutorialStats() {
    const { rows } = await db.query(
      `SELECT t.id, t.title, t.difficulty, t.view_count,
         (SELECT count(*) FROM tutorial_completions c WHERE c.tutorial_id = t.id)::int AS completions,
         (SELECT count(*) FROM bookmarks b WHERE b.tutorial_id = t.id)::int AS bookmarks
       FROM tutorials t ORDER BY t.view_count DESC`
    );
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      difficulty: r.difficulty,
      views: r.view_count,
      completions: r.completions,
      bookmarks: r.bookmarks,
      completionRate: r.view_count ? Math.round((r.completions / r.view_count) * 100) : 0
    }));
  },

  // Daily downloads for the last N days, split by platform, with zero-filled gaps
  async downloadsOverTime(days = 30) {
    const { rows } = await db.query(
      `SELECT to_char(day, 'YYYY-MM-DD') AS date,
         COALESCE(sum(CASE WHEN d.platform = 'windows' THEN 1 END), 0)::int AS windows,
         COALESCE(sum(CASE WHEN d.platform = 'linux' THEN 1 END), 0)::int AS linux
       FROM generate_series(current_date - ($1::int - 1), current_date, interval '1 day') AS day
       LEFT JOIN download_events d ON d.created_at::date = day::date
       GROUP BY day ORDER BY day`,
      [days]
    );
    return rows;
  }
};
