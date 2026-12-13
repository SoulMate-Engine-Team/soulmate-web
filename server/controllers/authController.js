const bcrypt = require('bcryptjs');
const User = require('../models/userModel');
const { signToken } = require('../middleware/auth');
const { unauthorized, conflict, badRequest } = require('../utils/httpError');

// POST /api/auth/register  — everyone who signs up is a Registered Developer
exports.register = async (req, res) => {
  const { username, email, password, displayName } = req.valid.body;
  if (await User.findByUsername(username)) throw conflict('That username is taken');
  if (await User.findByEmailOrUsername(email)) throw conflict('An account with that email already exists');

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ username, email, passwordHash, displayName: displayName || username });
  res.status(201).json({ token: signToken(user), user });
};

// POST /api/auth/login  — accepts email or username
exports.login = async (req, res) => {
  const { login, password } = req.valid.body;
  const found = await User.findByEmailOrUsername(login);
  // Same message for unknown user and wrong password, so accounts cannot be probed
  if (!found || !(await bcrypt.compare(password, found.passwordHash))) {
    throw unauthorized('Email/username or password is incorrect');
  }
  const { passwordHash, ...user } = found;
  res.json({ token: signToken(user), user });
};

// GET /api/auth/me
exports.me = async (req, res) => {
  res.json({ user: req.user });
};

// PUT /api/auth/password
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.valid.body;
  const found = await User.findByEmailOrUsername(req.user.email);
  if (!(await bcrypt.compare(currentPassword, found.passwordHash))) throw badRequest('Current password is incorrect');
  await User.updatePassword(req.user.id, await bcrypt.hash(newPassword, 10));
  res.json({ message: 'Password changed' });
};
