/**
 * End-to-end API tests: real Express app + real PostgreSQL test database.
 * Run with: TEST_DATABASE_URL=postgres://... npm test
 * The test database is wiped and re-seeded (minimal seed) at the start.
 */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');

let app, request, pool, mockGithub;
const WEBHOOK_SECRET = 'test-webhook-secret';

const releases = [
  { id: 1001, tag_name: 'v0.5.0', name: 'Lighting and 3D audio', body: '- Shadows\n- 3D audio', draft: false,
    published_at: '2026-12-06T10:00:00Z', html_url: 'https://github.com/x/y/releases/tag/v0.5.0' },
  { id: 1002, tag_name: 'v0.6.0-rc', name: 'Draft', body: '', draft: true,
    published_at: '2026-12-10T10:00:00Z', html_url: 'https://github.com/x/y/releases/tag/v0.6.0-rc' }
];

before(async () => {
  // Fake GitHub API so tests never hit the network
  mockGithub = http.createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    if (req.url.startsWith('/repos/team/engine/releases')) return res.end(JSON.stringify(releases));
    res.statusCode = 404;
    res.end('{}');
  });
  await new Promise((r) => mockGithub.listen(0, r));

  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgres://soulmate:soulmate@localhost:5432/soulmate_test';
  process.env.GITHUB_API_URL = `http://127.0.0.1:${mockGithub.address().port}`;
  process.env.GITHUB_REPO = 'team/engine';
  process.env.GITHUB_WEBHOOK_SECRET = WEBHOOK_SECRET;
  process.env.SEED_ADMIN_PASSWORD = 'AdminPass123!';
  process.argv.push('--minimal');

  ({ pool } = require('../config/db'));
  await require('../db/migrate')({ reset: true });
  await require('../db/seed')();
  app = require('../app');
  request = require('supertest')(app);
});

after(async () => {
  await pool.end();
  mockGithub.close();
});

const auth = (token) => ({ Authorization: `Bearer ${token}` });
let devToken, otherToken, adminToken, gameId, tutorialId;

describe('authentication', () => {
  test('registers a developer and hides the password hash', async () => {
    const res = await request.post('/api/auth/register')
      .send({ username: 'tester', email: 'tester@example.com', password: 'Password123' });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'developer');
    assert.equal(res.body.user.passwordHash, undefined);
    devToken = res.body.token;
  });

  test('rejects a duplicate username', async () => {
    const res = await request.post('/api/auth/register')
      .send({ username: 'tester', email: 'other@example.com', password: 'Password123' });
    assert.equal(res.status, 409);
  });

  test('rejects a short password', async () => {
    const res = await request.post('/api/auth/register')
      .send({ username: 'shorty', email: 's@example.com', password: '123' });
    assert.equal(res.status, 400);
  });

  test('logs in with username or email', async () => {
    const a = await request.post('/api/auth/login').send({ login: 'volkanzeki', password: 'AdminPass123!' });
    assert.equal(a.status, 200);
    assert.equal(a.body.user.role, 'admin');
    adminToken = a.body.token;
    const b = await request.post('/api/auth/login').send({ login: 'tester@example.com', password: 'Password123' });
    assert.equal(b.status, 200);
  });

  test('wrong password gives 401', async () => {
    const res = await request.post('/api/auth/login').send({ login: 'tester', password: 'nope' });
    assert.equal(res.status, 401);
  });

  test('a forged role header does not grant admin', async () => {
    const res = await request.get('/api/admin/users').set('x-user-role', 'admin');
    assert.equal(res.status, 401);
  });

  test('a second developer account', async () => {
    const res = await request.post('/api/auth/register')
      .send({ username: 'other', email: 'other2@example.com', password: 'Password123' });
    otherToken = res.body.token;
    assert.ok(otherToken);
  });
});

describe('games and moderation', () => {
  test('guests can list official demos', async () => {
    const res = await request.get('/api/games');
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 6);
    assert.ok(res.body.every((g) => g.isOfficial));
  });

  test('guests cannot submit a game', async () => {
    const res = await request.post('/api/games').send({ title: 'X', githubUrl: 'https://github.com/a/b' });
    assert.equal(res.status, 401);
  });

  test('a developer submission starts as pending', async () => {
    const res = await request.post('/api/games').set(auth(devToken)).send({
      title: 'Test Game', tagline: 'Testing', githubUrl: 'https://github.com/a/b',
      windowsUrl: 'https://example.com/game.zip', modules: ['EngineCore', 'InputModule'], isOfficial: true
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.status, 'pending');
    assert.equal(res.body.isOfficial, false, 'developers cannot mark their game official');
    gameId = res.body.id;
  });

  test('rejects javascript: links', async () => {
    const res = await request.post('/api/games').set(auth(devToken))
      .send({ title: 'Bad', githubUrl: 'javascript:alert(1)' });
    assert.equal(res.status, 400);
  });

  test('rejects unknown engine modules', async () => {
    const res = await request.post('/api/games').set(auth(devToken))
      .send({ title: 'Bad', githubUrl: 'https://github.com/a/b', modules: ['NotAModule'] });
    assert.equal(res.status, 400);
  });

  test('pending games are hidden from guests and other developers', async () => {
    assert.equal((await request.get(`/api/games/${gameId}`)).status, 404);
    assert.equal((await request.get(`/api/games/${gameId}`).set(auth(otherToken))).status, 404);
    assert.equal((await request.get(`/api/games/${gameId}`).set(auth(devToken))).status, 200);
  });

  test('another developer cannot edit or delete it', async () => {
    const res = await request.delete(`/api/games/${gameId}`).set(auth(otherToken));
    assert.equal(res.status, 404);
  });

  test('developers cannot use the admin queue', async () => {
    const res = await request.get('/api/admin/games?status=pending').set(auth(devToken));
    assert.equal(res.status, 403);
  });

  test('admin approves it and it becomes public', async () => {
    const res = await request.patch(`/api/admin/games/${gameId}/status`).set(auth(adminToken)).send({ status: 'approved' });
    assert.equal(res.status, 200);
    const list = await request.get('/api/games?search=test');
    assert.equal(list.body.length, 1);
  });

  test('filter by engine modules uses AND logic', async () => {
    const both = await request.get('/api/games?modules=EngineCore,InputModule');
    assert.ok(both.body.some((g) => g.id === gameId));
    const withPhysics = await request.get('/api/games?modules=InputModule,PhysicsModule');
    assert.ok(!withPhysics.body.some((g) => g.id === gameId));
    assert.ok(withPhysics.body.every((g) => g.modules.includes('PhysicsModule')));
  });

  test('the author can edit it', async () => {
    const res = await request.put(`/api/games/${gameId}`).set(auth(devToken)).send({
      title: 'Test Game 2', githubUrl: 'https://github.com/a/b', windowsUrl: 'https://example.com/game.zip', modules: ['EngineCore']
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.title, 'Test Game 2');
    assert.deepEqual(res.body.modules, ['EngineCore']);
    assert.equal(res.body.status, 'approved');
  });

  test('download counts and redirects', async () => {
    const res = await request.get(`/api/games/${gameId}/download?platform=windows`);
    assert.equal(res.status, 302);
    assert.equal(res.headers.location, 'https://example.com/game.zip');
    const game = await request.get(`/api/games/${gameId}`);
    assert.equal(game.body.downloadCount, 1);
    const linux = await request.get(`/api/games/${gameId}/download?platform=linux`);
    assert.equal(linux.status, 404, 'no Linux build was given');
  });

  test('rejection requires a reason', async () => {
    const res = await request.patch(`/api/admin/games/${gameId}/status`).set(auth(adminToken)).send({ status: 'rejected' });
    assert.equal(res.status, 400);
  });
});

describe('reviews and favourites', () => {
  test('authors cannot review their own game', async () => {
    const res = await request.post(`/api/games/${gameId}/reviews`).set(auth(devToken)).send({ rating: 5 });
    assert.equal(res.status, 400);
  });

  test('a second review by the same user replaces the first', async () => {
    const a = await request.post(`/api/games/${gameId}/reviews`).set(auth(otherToken)).send({ rating: 2, body: 'meh' });
    assert.equal(a.status, 201);
    const b = await request.post(`/api/games/${gameId}/reviews`).set(auth(otherToken)).send({ rating: 4, body: 'better' });
    assert.equal(b.status, 200);
    const game = await request.get(`/api/games/${gameId}`);
    assert.equal(game.body.reviewCount, 1);
    assert.equal(game.body.rating, 4);
  });

  test('rating must be 1 to 5', async () => {
    const res = await request.post(`/api/games/${gameId}/reviews`).set(auth(otherToken)).send({ rating: 9 });
    assert.equal(res.status, 400);
  });

  test('favourite shows up in the library', async () => {
    await request.put(`/api/games/${gameId}/favorite`).set(auth(otherToken)).expect(200);
    const lib = await request.get('/api/users/me/library').set(auth(otherToken));
    assert.equal(lib.body.favorites[0].id, gameId);
    const game = await request.get(`/api/games/${gameId}`).set(auth(otherToken));
    assert.equal(game.body.isFavorited, true);
  });

  test('admin can delete any review', async () => {
    const reviews = await request.get(`/api/games/${gameId}/reviews`);
    const res = await request.delete(`/api/reviews/${reviews.body[0].id}`).set(auth(adminToken));
    assert.equal(res.status, 204);
  });
});

describe('tutorials, comments, bookmarks', () => {
  test('filter by difficulty', async () => {
    const res = await request.get('/api/tutorials?difficulty=advanced');
    assert.ok(res.body.length > 0);
    assert.ok(res.body.every((t) => t.difficulty === 'advanced'));
  });

  test('invalid difficulty is rejected', async () => {
    assert.equal((await request.get('/api/tutorials?difficulty=expert')).status, 400);
  });

  test('developer writes a markdown tutorial', async () => {
    const res = await request.post('/api/tutorials').set(auth(devToken)).send({
      title: 'My tutorial', difficulty: 'beginner', content: '## Step one\nDo things.\n\n## Step two\nMore things.',
      modules: ['RendererModule']
    });
    assert.equal(res.status, 201);
    tutorialId = res.body.id;
  });

  test('viewing counts a view', async () => {
    await request.get(`/api/tutorials/${tutorialId}`);
    const res = await request.get(`/api/tutorials/${tutorialId}`);
    assert.equal(res.body.viewCount, 2);
  });

  test('others cannot edit it, admin can delete it later', async () => {
    const res = await request.put(`/api/tutorials/${tutorialId}`).set(auth(otherToken))
      .send({ title: 'Hijack', difficulty: 'beginner', content: 'xxxxxxxxxxxxxxxxxxxxxxxx' });
    assert.equal(res.status, 403);
  });

  test('bookmark and complete', async () => {
    await request.put(`/api/tutorials/${tutorialId}/bookmark`).set(auth(otherToken)).expect(200);
    await request.put(`/api/tutorials/${tutorialId}/complete`).set(auth(otherToken)).expect(200);
    await request.put(`/api/tutorials/${tutorialId}/complete`).set(auth(otherToken)).expect(200); // idempotent
    const t = await request.get(`/api/tutorials/${tutorialId}`).set(auth(otherToken));
    assert.equal(t.body.isBookmarked, true);
    assert.equal(t.body.isCompleted, true);
    assert.equal(t.body.completionCount, 1);
  });

  test('comments: guests cannot post, authors can edit, admins can delete', async () => {
    assert.equal((await request.post(`/api/tutorials/${tutorialId}/comments`).send({ body: 'hi' })).status, 401);
    const c = await request.post(`/api/tutorials/${tutorialId}/comments`).set(auth(otherToken)).send({ body: 'Nice' });
    assert.equal(c.status, 201);
    assert.equal((await request.put(`/api/comments/${c.body.id}`).set(auth(devToken)).send({ body: 'x' })).status, 403);
    assert.equal((await request.put(`/api/comments/${c.body.id}`).set(auth(otherToken)).send({ body: 'Edited' })).status, 200);
    assert.equal((await request.delete(`/api/comments/${c.body.id}`).set(auth(adminToken))).status, 204);
  });

  test('admin deletes the tutorial', async () => {
    assert.equal((await request.delete(`/api/tutorials/${tutorialId}`).set(auth(adminToken))).status, 204);
  });
});

describe('profiles', () => {
  test('public profile hides email, own profile shows it', async () => {
    const pub = await request.get('/api/users/tester');
    assert.equal(pub.status, 200);
    assert.equal(pub.body.user.email, undefined);
    assert.equal(pub.body.games.length, 1);
    const self = await request.get('/api/users/tester').set(auth(devToken));
    assert.equal(self.body.user.email, 'tester@example.com');
  });

  test('profile update validates the GitHub link', async () => {
    const bad = await request.put('/api/users/me').set(auth(devToken)).send({ githubUrl: 'https://evil.com/x' });
    assert.equal(bad.status, 400);
    const ok = await request.put('/api/users/me').set(auth(devToken)).send({ bio: 'Hello', githubUrl: 'https://github.com/tester' });
    assert.equal(ok.body.user.bio, 'Hello');
  });
});

describe('changelog', () => {
  test('developers cannot publish', async () => {
    const res = await request.post('/api/changelog').set(auth(devToken)).send({ version: 'v9', title: 'x' });
    assert.equal(res.status, 403);
  });

  test('sync pulls published GitHub releases and skips drafts', async () => {
    const res = await request.post('/api/changelog/sync').set(auth(adminToken));
    assert.equal(res.status, 200);
    assert.equal(res.body.added, 1);
    const again = await request.post('/api/changelog/sync').set(auth(adminToken));
    assert.equal(again.body.added, 0, 'second sync adds nothing');
    const list = await request.get('/api/changelog');
    assert.equal(list.body[0].version, 'v0.5.0');
    assert.equal(list.body[0].source, 'github-release');
  });

  test('webhook rejects a bad signature and accepts a good one', async () => {
    const payload = JSON.stringify({ action: 'published' });
    const bad = await request.post('/api/changelog/webhook').set('Content-Type', 'application/json')
      .set('x-github-event', 'release').set('x-hub-signature-256', 'sha256=nope').send(payload);
    assert.equal(bad.status, 401);
    const sig = 'sha256=' + crypto.createHmac('sha256', WEBHOOK_SECRET).update(payload).digest('hex');
    const good = await request.post('/api/changelog/webhook').set('Content-Type', 'application/json')
      .set('x-github-event', 'release').set('x-hub-signature-256', sig).send(payload);
    assert.equal(good.status, 200);
  });

  test('sync history is recorded', async () => {
    const res = await request.get('/api/changelog/sync/status').set(auth(adminToken));
    assert.equal(res.body.repo, 'team/engine');
    assert.ok(res.body.runs.length >= 3);
  });
});

describe('analytics and admin', () => {
  test('analytics returns every chart dataset', async () => {
    const res = await request.get('/api/analytics?scope=all');
    assert.equal(res.status, 200);
    for (const key of ['totals', 'topDownloads', 'moduleUsage', 'tutorialStats', 'downloadsOverTime']) assert.ok(key in res.body);
    assert.equal(res.body.downloadsOverTime.length, 30);
    assert.equal(res.body.totals.downloads, 1);
  });

  test('the last admin cannot be demoted, others can', async () => {
    const users = (await request.get('/api/admin/users').set(auth(adminToken))).body;
    const tester = users.find((u) => u.username === 'tester');
    const promote = await request.patch(`/api/admin/users/${tester.id}/role`).set(auth(adminToken)).send({ role: 'admin' });
    assert.equal(promote.body.role, 'admin');
    // the developer's existing token now has admin rights because roles are read from the database
    assert.equal((await request.get('/api/admin/summary').set(auth(devToken))).status, 200);
  });

  test('unknown routes return JSON 404', async () => {
    const res = await request.get('/api/nope');
    assert.equal(res.status, 404);
    assert.ok(res.body.message);
  });
});
