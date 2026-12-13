const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const ctrl = require('../controllers/authController');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const s = require('../validators/schemas');

// Slows down password guessing: 20 attempts per 15 minutes per IP
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Too many attempts. Try again in a few minutes.' } });

router.post('/register', authLimiter, validate(s.register), ctrl.register);
router.post('/login', authLimiter, validate(s.login), ctrl.login);
router.get('/me', requireAuth, ctrl.me);
router.put('/password', requireAuth, validate(s.passwordChange), ctrl.changePassword);

module.exports = router;
