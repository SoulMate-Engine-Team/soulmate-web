const router = require('express').Router();
const ctrl = require('../controllers/gameController');
const { requireAuth } = require('../middleware/auth');

router.delete('/:id', requireAuth, ctrl.removeReview);

module.exports = router;
