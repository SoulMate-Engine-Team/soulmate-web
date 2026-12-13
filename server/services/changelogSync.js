// Pulls the engine changelog from GitHub. Runs three ways:
//  1. an admin presses "Sync from GitHub" on the dashboard (trigger = 'manual')
//  2. on a timer every GITHUB_SYNC_INTERVAL_MINUTES (trigger = 'schedule')
//  3. when GitHub calls our webhook after a release or push (trigger = 'webhook')
const crypto = require('crypto');
const env = require('../config/env');
const Changelog = require('../models/changelogModel');
const github = require('./githubService');

let running = null; // prevents two syncs at once

async function syncChangelog(trigger = 'manual') {
  if (running) return running;
  running = (async () => {
    try {
      const entries = await github.fetchEntries();
      let added = 0;
      let updated = 0;
      for (const e of entries) {
        const result = await Changelog.upsertExternal(e);
        if (result === 'added') added += 1;
        if (result === 'updated') updated += 1;
      }
      const message = `Checked ${entries.length} item(s) from ${env.github.repo}`;
      await Changelog.logSync({ trigger, status: 'success', added, updated, message });
      return { ok: true, added, updated, checked: entries.length, message };
    } catch (err) {
      await Changelog.logSync({ trigger, status: 'error', message: err.message }).catch(() => {});
      return { ok: false, added: 0, updated: 0, message: err.message };
    } finally {
      running = null;
    }
  })();
  return running;
}

function startScheduler() {
  const minutes = env.github.intervalMinutes;
  if (!env.github.repo || !minutes || minutes <= 0) return null;
  const timer = setInterval(() => syncChangelog('schedule'), minutes * 60 * 1000);
  timer.unref();
  // First sync shortly after boot
  setTimeout(() => syncChangelog('schedule'), 5000).unref();
  console.log(`Changelog sync from ${env.github.repo} every ${minutes} min`);
  return timer;
}

// GitHub signs webhook payloads with HMAC-SHA256 using the shared secret
function verifyWebhookSignature(rawBody, signatureHeader) {
  if (!env.github.webhookSecret || !rawBody || !signatureHeader) return false;
  const expected = 'sha256=' + crypto.createHmac('sha256', env.github.webhookSecret).update(rawBody).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signatureHeader));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = { syncChangelog, startScheduler, verifyWebhookSignature };
