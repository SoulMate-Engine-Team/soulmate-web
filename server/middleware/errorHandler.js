const env = require('../config/env');

function notFoundHandler(req, res) {
  res.status(404).json({ message: `No route for ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Multer (upload) errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ message: 'Image is too large. The limit is 3 MB.' });
  }
  // PostgreSQL unique violation
  if (err.code === '23505') {
    return res.status(409).json({ message: 'That value is already taken', detail: err.detail });
  }
  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body is not valid JSON' });
  }

  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    message: status >= 500 && env.isProduction ? 'Internal server error' : err.message,
    ...(err.details ? { details: err.details } : {})
  });
}

module.exports = { notFoundHandler, errorHandler };
