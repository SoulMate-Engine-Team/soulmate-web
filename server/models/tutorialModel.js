const db = require('../config/db');
const Module = require('./moduleModel');

const DIFFICULTY_ORDER = `CASE t.difficulty WHEN 'beginner' THEN 1 WHEN 'intermediate' THEN 2 ELSE 3 END`;

const toTutorial = (r, { withContent = false } = {}) => ({
  id: r.id,
  title: r.title,
  summary: r.summary,
  ...(withContent ? { content: r.content } : {}),
  difficulty: r.difficulty,
  estimatedMinutes: r.estimated_minutes,
  viewCount: r.view_count,
  completionCount: r.completion_count || 0,
  commentCount: r.comment_count || 0,
  modules: r.modules || [],
  isBookmarked: Boolean(r.is_bookmarked),
  isCompleted: Boolean(r.is_completed),
  author: { id: r.author_id, username: r.username, displayName: r.display_name },
  createdAt: r.created_at,
  updatedAt: r.updated_at
});

const BASE_SELECT = `
  SELECT t.*, u.username, u.display_name,
    (SELECT count(*) FROM tutorial_completions c WHERE c.tutorial_id = t.id)::int AS completion_count,
    (SELECT count(*) FROM comments cm WHERE cm.tutorial_id = t.id)::int AS comment_count,
    ARRAY(SELECT em.slug FROM tutorial_modules tm JOIN engine_modules em ON em.id = tm.module_id
          WHERE tm.tutorial_id = t.id ORDER BY em.name) AS modules,
    EXISTS(SELECT 1 FROM bookmarks b WHERE b.tutorial_id = t.id AND b.user_id = $1) AS is_bookmarked,
    EXISTS(SELECT 1 FROM tutorial_completions c WHERE c.tutorial_id = t.id AND c.user_id = $1) AS is_completed
  FROM tutorials t JOIN users u ON u.id = t.author_id`;

const SORTS = {
  newest: 't.created_at DESC',
  popular: 't.view_count DESC',
  difficulty: `${DIFFICULTY_ORDER}, t.id`, // within a level: the order the tutorials were added (reading order)
  title: 'lower(t.title)'
};

async function replaceModules(client, tutorialId, slugs) {
  const ids = await Module.idsForSlugs(slugs, client);
  await client.query('DELETE FROM tutorial_modules WHERE tutorial_id = $1', [tutorialId]);
  if (ids.length) {
    await client.query(
      'INSERT INTO tutorial_modules (tutorial_id, module_id) SELECT $1, unnest($2::int[])',
      [tutorialId, ids]
    );
  }
}

module.exports = {
  async list({ search, difficulty, module, authorId, sort = 'difficulty', viewerId = null } = {}) {
    const params = [viewerId];
    const where = ['true'];
    const add = (v) => {
      params.push(v);
      return `$${params.length}`;
    };
    if (search) {
      const p = add(`%${search}%`);
      where.push(`(t.title ILIKE ${p} OR t.summary ILIKE ${p})`);
    }
    if (difficulty) where.push(`t.difficulty = ${add(difficulty)}`);
    if (module) {
      where.push(`EXISTS(SELECT 1 FROM tutorial_modules tm JOIN engine_modules em ON em.id = tm.module_id
                         WHERE tm.tutorial_id = t.id AND em.slug = ${add(module)})`);
    }
    if (authorId) where.push(`t.author_id = ${add(authorId)}`);
    const { rows } = await db.query(
      `${BASE_SELECT} WHERE ${where.join(' AND ')} ORDER BY ${SORTS[sort] || SORTS.difficulty}`,
      params
    );
    return rows.map((r) => toTutorial(r));
  },

  async findById(id, viewerId = null) {
    const { rows } = await db.query(`${BASE_SELECT} WHERE t.id = $2`, [viewerId, id]);
    return rows[0] ? toTutorial(rows[0], { withContent: true }) : null;
  },

  async create(authorId, d) {
    return db.transaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO tutorials (author_id, title, summary, content, difficulty, estimated_minutes)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [authorId, d.title, d.summary, d.content, d.difficulty, d.estimatedMinutes]
      );
      await replaceModules(client, rows[0].id, d.modules);
      return rows[0].id;
    });
  },

  async update(id, d) {
    return db.transaction(async (client) => {
      await client.query(
        `UPDATE tutorials SET title=$2, summary=$3, content=$4, difficulty=$5, estimated_minutes=$6,
           updated_at=now() WHERE id=$1`,
        [id, d.title, d.summary, d.content, d.difficulty, d.estimatedMinutes]
      );
      await replaceModules(client, id, d.modules);
    });
  },

  async remove(id) {
    await db.query('DELETE FROM tutorials WHERE id = $1', [id]);
  },

  async incrementViews(id) {
    await db.query('UPDATE tutorials SET view_count = view_count + 1 WHERE id = $1', [id]);
  },

  async setBookmark(userId, tutorialId, on) {
    if (on) {
      await db.query(
        'INSERT INTO bookmarks (user_id, tutorial_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [userId, tutorialId]
      );
    } else {
      await db.query('DELETE FROM bookmarks WHERE user_id = $1 AND tutorial_id = $2', [userId, tutorialId]);
    }
  },

  async setCompleted(userId, tutorialId, on) {
    if (on) {
      await db.query(
        'INSERT INTO tutorial_completions (user_id, tutorial_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [userId, tutorialId]
      );
    } else {
      await db.query('DELETE FROM tutorial_completions WHERE user_id = $1 AND tutorial_id = $2', [userId, tutorialId]);
    }
  },

  async bookmarksOf(userId) {
    const { rows } = await db.query(
      `${BASE_SELECT} JOIN bookmarks bm ON bm.tutorial_id = t.id AND bm.user_id = $1 ORDER BY bm.created_at DESC`,
      [userId]
    );
    return rows.map((r) => toTutorial(r));
  },

  async completedBy(userId) {
    const { rows } = await db.query(
      `${BASE_SELECT} JOIN tutorial_completions tc ON tc.tutorial_id = t.id AND tc.user_id = $1
       ORDER BY tc.completed_at DESC`,
      [userId]
    );
    return rows.map((r) => toTutorial(r));
  }
};
