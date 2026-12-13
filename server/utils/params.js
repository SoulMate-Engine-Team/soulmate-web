const { notFound } = require('./httpError');

// Route ids must be positive integers; anything else is treated as "not found"
function idParam(req, name = 'id', what = 'Resource') {
  const n = Number(req.params[name]);
  if (!Number.isInteger(n) || n <= 0) throw notFound(what);
  return n;
}

module.exports = { idParam };
