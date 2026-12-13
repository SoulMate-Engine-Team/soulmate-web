const router = require('express').Router();
const ctrl = require('../controllers/gameController');
const validate = require('../middleware/validate');
const { requireRole, requireAuth } = require('../middleware/auth');
const s = require('../validators/schemas');

const developer = requireRole('developer', 'admin');

router.get('/', validate(s.gameQuery, 'query'), ctrl.list);
router.post('/', developer, validate(s.game), ctrl.create);
router.get('/:id', ctrl.get);
router.put('/:id', developer, validate(s.game), ctrl.update);
router.delete('/:id', developer, ctrl.remove);

router.get('/:id/download', ctrl.download);
router.put('/:id/favorite', requireAuth, ctrl.favorite);
router.delete('/:id/favorite', requireAuth, ctrl.favorite);

router.get('/:id/reviews', ctrl.listReviews);
router.post('/:id/reviews', developer, validate(s.review), ctrl.saveReview);

module.exports = router;
