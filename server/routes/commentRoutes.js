const router = require('express').Router();
const ctrl = require('../controllers/tutorialController');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const s = require('../validators/schemas');

router.put('/:id', requireAuth, validate(s.comment), ctrl.editComment);
router.delete('/:id', requireAuth, ctrl.removeComment);

module.exports = router;
