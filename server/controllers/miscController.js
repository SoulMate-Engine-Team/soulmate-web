const Module = require('../models/moduleModel');
const Image = require('../models/imageModel');
const { badRequest, notFound } = require('../utils/httpError');
const { idParam } = require('../utils/params');

// GET /api/modules — the engine modules games and tutorials can be tagged with
exports.listModules = async (req, res) => {
  res.json(await Module.list());
};

// POST /api/uploads/images (multipart field "image")
exports.uploadImage = async (req, res) => {
  if (!req.file) throw badRequest('Choose an image to upload');
  const id = await Image.create({ ownerId: req.user.id, mimeType: req.file.mimetype, data: req.file.buffer });
  res.status(201).json({ id, url: `/api/images/${id}` });
};

// GET /api/images/:id
exports.getImage = async (req, res) => {
  const image = await Image.find(idParam(req, 'id', 'Image'));
  if (!image) throw notFound('Image');
  res.set('Content-Type', image.mime_type);
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.send(image.data);
};
