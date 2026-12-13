const router = require('express').Router();
const ctrl = require('../controllers/userController');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const s = require('../validators/schemas');

router.get('/me/library', requireAuth, ctrl.getLibrary);
router.put('/me', requireAuth, validate(s.profileUpdate), ctrl.updateMe);
router.get('/:username', ctrl.getProfile);

module.exports = router;
