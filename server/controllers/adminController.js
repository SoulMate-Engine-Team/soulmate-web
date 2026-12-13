const Game = require('../models/gameModel');
const User = require('../models/userModel');
const Review = require('../models/reviewModel');
const Comment = require('../models/commentModel');
const { notFound, badRequest } = require('../utils/httpError');
const { idParam } = require('../utils/params');

// GET /api/admin/summary — counts for the dashboard header
exports.summary = async (req, res) => {
  res.json({ games: await Game.countByStatus() });
};

// GET /api/admin/games?status=pending
exports.listGames = async (req, res) => {
  const allowed = ['pending', 'approved', 'featured', 'rejected'];
  const statuses = allowed.includes(req.query.status) ? [req.query.status] : allowed;
  res.json(await Game.list({ statuses, sort: 'newest', viewerId: req.user.id, limit: 200 }));
};

// PATCH /api/admin/games/:id/status — approve, feature, reject or send back to pending
exports.setGameStatus = async (req, res) => {
  const id = idParam(req, 'id', 'Game');
  if (!(await Game.findById(id))) throw notFound('Game');
  const { status, reason } = req.valid.body;
  if (status === 'rejected' && !reason) throw badRequest('Give the developer a reason for the rejection');
  await Game.setStatus(id, status, reason);
  res.json(await Game.findById(id, req.user.id));
};

// GET /api/admin/users
exports.listUsers = async (req, res) => {
  res.json(await User.listWithStats());
};

// PATCH /api/admin/users/:id/role — promote to Core Maintainer or demote
exports.setUserRole = async (req, res) => {
  const id = idParam(req, 'id', 'User');
  const target = await User.findById(id);
  if (!target) throw notFound('User');
  const { role } = req.valid.body;
  if (target.role === 'admin' && role !== 'admin' && (await User.countAdmins()) <= 1) {
    throw badRequest('The last admin cannot be demoted');
  }
  res.json(await User.updateRole(id, role));
};

// GET /api/admin/activity — latest reviews and comments to moderate
exports.activity = async (req, res) => {
  const [reviews, comments] = await Promise.all([Review.recent(40), Comment.recent(40)]);
  res.json({ reviews, comments });
};
