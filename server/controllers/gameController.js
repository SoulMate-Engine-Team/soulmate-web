const Game = require('../models/gameModel');
const Review = require('../models/reviewModel');
const Image = require('../models/imageModel');
const { assertOwnerOrAdmin } = require('../middleware/auth');
const { notFound, badRequest, forbidden } = require('../utils/httpError');
const { idParam } = require('../utils/params');

const isAdmin = (user) => user?.role === 'admin';

// Pending and rejected games are only visible to their author and admins
async function loadVisibleGame(req) {
  const id = idParam(req, 'id', 'Game');
  const game = await Game.findById(id, req.user?.id);
  if (!game) throw notFound('Game');
  const visible = Game.PUBLIC_STATUSES.includes(game.status) || isAdmin(req.user) || req.user?.id === game.author.id;
  if (!visible) throw notFound('Game');
  return game;
}

async function assertCanUseImage(user, imageId) {
  if (!imageId) return;
  const owner = await Image.ownerOf(imageId);
  if (owner === undefined) throw badRequest('Cover image not found. Upload it again.');
  if (owner !== user.id && !isAdmin(user)) throw forbidden('You can only use images you uploaded');
}

// GET /api/games?search=&modules=a,b&official=true&sort=downloads
exports.list = async (req, res) => {
  const games = await Game.list({ ...req.valid.query, viewerId: req.user?.id });
  res.json(games);
};

// GET /api/games/:id
exports.get = async (req, res) => {
  const game = await loadVisibleGame(req);
  if (Game.PUBLIC_STATUSES.includes(game.status)) await Game.incrementViews(game.id);
  res.json(game);
};

// POST /api/games — developers' submissions wait for admin approval
exports.create = async (req, res) => {
  const data = req.valid.body;
  await assertCanUseImage(req.user, data.coverImageId);
  const admin = isAdmin(req.user);
  const id = await Game.create(req.user.id, {
    ...data,
    status: admin ? 'approved' : 'pending',
    isOfficial: admin ? Boolean(data.isOfficial) : false
  });
  res.status(201).json(await Game.findById(id, req.user.id));
};

// PUT /api/games/:id — author or admin
exports.update = async (req, res) => {
  const game = await loadVisibleGame(req);
  assertOwnerOrAdmin(req.user, game.author.id);
  const data = req.valid.body;
  if (data.coverImageId !== game.coverImageId) await assertCanUseImage(req.user, data.coverImageId);

  const admin = isAdmin(req.user);
  await Game.update(game.id, {
    ...data,
    // A rejected game goes back into the review queue once its author edits it
    status: !admin && game.status === 'rejected' ? 'pending' : game.status,
    rejectionReason: !admin && game.status === 'rejected' ? null : game.rejectionReason,
    isOfficial: admin && typeof data.isOfficial === 'boolean' ? data.isOfficial : game.isOfficial
  });
  res.json(await Game.findById(game.id, req.user.id));
};

// DELETE /api/games/:id — author or admin
exports.remove = async (req, res) => {
  const game = await loadVisibleGame(req);
  assertOwnerOrAdmin(req.user, game.author.id);
  await Game.remove(game.id);
  res.status(204).end();
};

// GET /api/games/:id/download?platform=windows — counts the download, then redirects to the binary
exports.download = async (req, res) => {
  const id = idParam(req, 'id', 'Game');
  const platform = req.query.platform === 'linux' ? 'linux' : 'windows';
  const game = await Game.findById(id);
  if (!game || !Game.PUBLIC_STATUSES.includes(game.status)) throw notFound('Game');
  const url = platform === 'linux' ? game.linuxUrl : game.windowsUrl;
  if (!url) throw notFound(`${platform === 'linux' ? 'Linux' : 'Windows'} build`);
  await Game.recordDownload(game.id, platform);
  res.redirect(302, url);
};

// PUT/DELETE /api/games/:id/favorite
exports.favorite = async (req, res) => {
  const game = await loadVisibleGame(req);
  await Game.setFavorite(req.user.id, game.id, req.method === 'PUT');
  res.json({ isFavorited: req.method === 'PUT' });
};

// GET /api/games/:id/reviews
exports.listReviews = async (req, res) => {
  const game = await loadVisibleGame(req);
  res.json(await Review.listForGame(game.id));
};

// POST /api/games/:id/reviews — creates or replaces the caller's review
exports.saveReview = async (req, res) => {
  const game = await loadVisibleGame(req);
  if (game.author.id === req.user.id) throw badRequest('You cannot review your own game');
  const { inserted, id } = await Review.upsert({ gameId: game.id, userId: req.user.id, ...req.valid.body });
  res.status(inserted ? 201 : 200).json(await Review.find(id));
};

// DELETE /api/reviews/:id — review author or admin (moderation)
exports.removeReview = async (req, res) => {
  const review = await Review.find(idParam(req, 'id', 'Review'));
  if (!review) throw notFound('Review');
  assertOwnerOrAdmin(req.user, review.author.id);
  await Review.remove(review.id);
  res.status(204).end();
};
