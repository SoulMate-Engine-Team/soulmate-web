const env = require('../config/env');
const Changelog = require('../models/changelogModel');
const { syncChangelog, verifyWebhookSignature } = require('../services/changelogSync');
const { notFound, unauthorized } = require('../utils/httpError');
const { idParam } = require('../utils/params');

// GET /api/changelog — admins also see unpublished (hidden) entries
exports.list = async (req, res) => {
  res.json(await Changelog.list({ includeUnpublished: req.user?.role === 'admin' && req.query.all === 'true' }));
};

// POST /api/changelog — write a release note by hand
exports.create = async (req, res) => {
  res.status(201).json(await Changelog.create(req.valid.body, req.user.id));
};

// PUT /api/changelog/:id — also used to hide/show synced entries
exports.update = async (req, res) => {
  const existing = await Changelog.find(idParam(req, 'id', 'Changelog entry'));
  if (!existing) throw notFound('Changelog entry');
  const body = req.valid.body;
  res.json(await Changelog.update(existing.id, { ...body, releaseDate: body.releaseDate || existing.releaseDate }));
};

exports.remove = async (req, res) => {
  await Changelog.remove(idParam(req, 'id', 'Changelog entry'));
  res.status(204).end();
};

// POST /api/changelog/sync — "Sync from GitHub" button
exports.sync = async (req, res) => {
  const result = await syncChangelog('manual');
  res.status(result.ok ? 200 : 502).json(result);
};

// GET /api/changelog/sync/status — what the admin dashboard shows about automatic syncing
exports.syncStatus = async (req, res) => {
  res.json({
    repo: env.github.repo || null,
    mode: env.github.mode,
    intervalMinutes: env.github.repo ? env.github.intervalMinutes : 0,
    webhookEnabled: Boolean(env.github.webhookSecret),
    tokenConfigured: Boolean(env.github.token),
    runs: await Changelog.recentSyncs(10)
  });
};

// POST /api/changelog/webhook — GitHub calls this on release/push events
exports.webhook = async (req, res) => {
  if (!verifyWebhookSignature(req.rawBody, req.headers['x-hub-signature-256'])) {
    throw unauthorized('Invalid webhook signature');
  }
  const event = req.headers['x-github-event'];
  if (event === 'ping') return res.json({ message: 'pong' });
  if (event !== 'release' && event !== 'push') return res.json({ message: `Ignored ${event} event` });
  const result = await syncChangelog('webhook');
  res.json(result);
};
