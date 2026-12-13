const Tutorial = require('../models/tutorialModel');
const Comment = require('../models/commentModel');
const { assertOwnerOrAdmin } = require('../middleware/auth');
const { notFound, forbidden } = require('../utils/httpError');
const { idParam } = require('../utils/params');

async function load(req) {
  const tutorial = await Tutorial.findById(idParam(req, 'id', 'Tutorial'), req.user?.id);
  if (!tutorial) throw notFound('Tutorial');
  return tutorial;
}

// GET /api/tutorials?search=&difficulty=beginner&module=RendererModule&sort=
exports.list = async (req, res) => {
  res.json(await Tutorial.list({ ...req.valid.query, viewerId: req.user?.id }));
};

// GET /api/tutorials/:id — counts a view
exports.get = async (req, res) => {
  const tutorial = await load(req);
  await Tutorial.incrementViews(tutorial.id);
  res.json({ ...tutorial, viewCount: tutorial.viewCount + 1 });
};

exports.create = async (req, res) => {
  const id = await Tutorial.create(req.user.id, req.valid.body);
  res.status(201).json(await Tutorial.findById(id, req.user.id));
};

exports.update = async (req, res) => {
  const tutorial = await load(req);
  assertOwnerOrAdmin(req.user, tutorial.author.id);
  await Tutorial.update(tutorial.id, req.valid.body);
  res.json(await Tutorial.findById(tutorial.id, req.user.id));
};

exports.remove = async (req, res) => {
  const tutorial = await load(req);
  assertOwnerOrAdmin(req.user, tutorial.author.id);
  await Tutorial.remove(tutorial.id);
  res.status(204).end();
};

// PUT/DELETE /api/tutorials/:id/bookmark
exports.bookmark = async (req, res) => {
  const tutorial = await load(req);
  await Tutorial.setBookmark(req.user.id, tutorial.id, req.method === 'PUT');
  res.json({ isBookmarked: req.method === 'PUT' });
};

// PUT/DELETE /api/tutorials/:id/complete
exports.complete = async (req, res) => {
  const tutorial = await load(req);
  await Tutorial.setCompleted(req.user.id, tutorial.id, req.method === 'PUT');
  res.json({ isCompleted: req.method === 'PUT' });
};

// GET /api/tutorials/:id/comments
exports.listComments = async (req, res) => {
  const tutorial = await load(req);
  res.json(await Comment.listForTutorial(tutorial.id));
};

// POST /api/tutorials/:id/comments
exports.addComment = async (req, res) => {
  const tutorial = await load(req);
  const id = await Comment.create({ tutorialId: tutorial.id, userId: req.user.id, body: req.valid.body.body });
  res.status(201).json(await Comment.find(id));
};

async function loadComment(req) {
  const comment = await Comment.find(idParam(req, 'id', 'Comment'));
  if (!comment) throw notFound('Comment');
  return comment;
}

// PUT /api/comments/:id — only the author can edit
exports.editComment = async (req, res) => {
  const comment = await loadComment(req);
  if (comment.author.id !== req.user.id) throw forbidden('Only the author can edit this comment');
  await Comment.update(comment.id, req.valid.body.body);
  res.json(await Comment.find(comment.id));
};

// DELETE /api/comments/:id — author or admin (moderation)
exports.removeComment = async (req, res) => {
  const comment = await loadComment(req);
  assertOwnerOrAdmin(req.user, comment.author.id);
  await Comment.remove(comment.id);
  res.status(204).end();
};
