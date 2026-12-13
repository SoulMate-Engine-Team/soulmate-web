const db = require('../config/db');

const toUser = (r) =>
  r && {
    id: r.id,
    username: r.username,
    email: r.email,
    displayName: r.display_name,
    role: r.role,
    bio: r.bio,
    githubUrl: r.github_url,
    createdAt: r.created_at
  };

// Public version hides the email address
const toPublicUser = (r) => {
  const u = toUser(r);
  if (u) delete u.email;
  return u;
};

const COLS = 'id, username, email, display_name, role, bio, github_url, created_at';

module.exports = {
  toPublicUser,

  async findById(id) {
    const { rows } = await db.query(`SELECT ${COLS} FROM users WHERE id = $1`, [id]);
    return toUser(rows[0]);
  },

  async findByUsername(username) {
    const { rows } = await db.query(`SELECT ${COLS} FROM users WHERE lower(username) = lower($1)`, [username]);
    return toUser(rows[0]);
  },

  // Only used by login: returns the password hash too
  async findByEmailOrUsername(login) {
    const { rows } = await db.query(
      `SELECT ${COLS}, password_hash FROM users WHERE lower(email) = lower($1) OR lower(username) = lower($1)`,
      [login]
    );
    return rows[0] ? { ...toUser(rows[0]), passwordHash: rows[0].password_hash } : null;
  },

  async create({ username, email, passwordHash, displayName, role = 'developer', bio = '', githubUrl = null }) {
    const { rows } = await db.query(
      `INSERT INTO users (username, email, password_hash, display_name, role, bio, github_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING ${COLS}`,
      [username, email.toLowerCase(), passwordHash, displayName, role, bio, githubUrl]
    );
    return toUser(rows[0]);
  },

  async updateProfile(id, { displayName, bio, githubUrl }) {
    const { rows } = await db.query(
      `UPDATE users SET
         display_name = COALESCE($2, display_name),
         bio = COALESCE($3, bio),
         github_url = CASE WHEN $4::text IS NULL THEN github_url WHEN $4 = '' THEN NULL ELSE $4 END
       WHERE id = $1 RETURNING ${COLS}`,
      [id, displayName ?? null, bio ?? null, githubUrl ?? null]
    );
    return toUser(rows[0]);
  },

  async updatePassword(id, passwordHash) {
    await db.query('UPDATE users SET password_hash = $2 WHERE id = $1', [id, passwordHash]);
  },

  async listWithStats() {
    const { rows } = await db.query(
      `SELECT ${COLS},
         (SELECT count(*) FROM games g WHERE g.author_id = u.id)::int AS game_count,
         (SELECT count(*) FROM tutorials t WHERE t.author_id = u.id)::int AS tutorial_count
       FROM users u ORDER BY created_at DESC`
    );
    return rows.map((r) => ({ ...toUser(r), gameCount: r.game_count, tutorialCount: r.tutorial_count }));
  },

  async updateRole(id, role) {
    const { rows } = await db.query(`UPDATE users SET role = $2 WHERE id = $1 RETURNING ${COLS}`, [id, role]);
    return toUser(rows[0]);
  },

  async countAdmins() {
    const { rows } = await db.query(`SELECT count(*)::int AS n FROM users WHERE role = 'admin'`);
    return rows[0].n;
  },

  async remove(id) {
    await db.query('DELETE FROM users WHERE id = $1', [id]);
  }
};
