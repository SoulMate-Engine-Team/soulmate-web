const multer = require('multer');
const { badRequest } = require('../utils/httpError');

const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

// Files are kept in memory and then written to the images table (no disk needed on the host)
const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype)) return cb(badRequest('Upload a PNG, JPEG, WebP or GIF image'));
    cb(null, true);
  }
}).single('image');

module.exports = { uploadImage };
