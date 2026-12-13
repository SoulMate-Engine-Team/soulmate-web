const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/userModel');
const { unauthorized, forbidden } = require('../utils/httpError');

/**
 * Reads "Authorization: Bearer <token>" if present and attaches req.user.
 * Requests without a token continue as guests (req.user = null).
 * The user is re-loaded from the database so a role change or deleted account takes effect immediately.
 */
async function attachUser(req, res, next) {
  req.user = null;
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return next();

  try {
    const payload = jwt.verify(header.slice(7), env.jwtSecret);
    req.user = await User.findById(payload.sub);
  } catch {
    req.user = null; // invalid or expired token: treat as guest
  }
  next();
}

// Blocks guests
function requireAuth(req, res, next) {
  if (!req.user) return next(unauthorized());
  next();
}

// Blocks anyone whose role is not in the list. 'admin' is the Core Maintainer role.
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return next(unauthorized());
  if (!roles.includes(req.user.role)) return next(forbidden(`Requires role: ${roles.join(' or ')}`));
  next();
};

// Owner-or-admin check used by controllers after loading a record
function assertOwnerOrAdmin(user, ownerId) {
  if (!user) throw unauthorized();
  if (user.role !== 'admin' && user.id !== ownerId) throw forbidden('Only the author or an admin can do this');
}

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

module.exports = { attachUser, requireAuth, requireRole, assertOwnerOrAdmin, signToken };
