const Analytics = require('../models/analyticsModel');

// GET /api/analytics?scope=community|all&days=30
exports.overview = async (req, res) => {
  const scope = req.query.scope === 'all' ? 'all' : 'community';
  const days = Math.min(Math.max(Number(req.query.days) || 30, 7), 180);
  const [totals, topDownloads, moduleUsage, tutorialStats, downloadsOverTime] = await Promise.all([
    Analytics.totals(),
    Analytics.topDownloads(8),
    Analytics.moduleUsage(scope),
    Analytics.tutorialStats(),
    Analytics.downloadsOverTime(days)
  ]);
  res.json({ scope, days, totals, topDownloads, moduleUsage, tutorialStats, downloadsOverTime });
};
