const router = require('express').Router();
const ctrl = require('../controllers/tutorialController');
const validate = require('../middleware/validate');
const { requireRole, requireAuth } = require('../middleware/auth');
const s = require('../validators/schemas');

const developer = requireRole('developer', 'admin');

router.get('/', validate(s.tutorialQuery, 'query'), ctrl.list);
router.post('/', developer, validate(s.tutorial), ctrl.create);
router.get('/:id', ctrl.get);
router.put('/:id', developer, validate(s.tutorial), ctrl.update);
router.delete('/:id', developer, ctrl.remove);

router.put('/:id/bookmark', requireAuth, ctrl.bookmark);
router.delete('/:id/bookmark', requireAuth, ctrl.bookmark);
router.put('/:id/complete', requireAuth, ctrl.complete);
router.delete('/:id/complete', requireAuth, ctrl.complete);

router.get('/:id/comments', ctrl.listComments);
router.post('/:id/comments', developer, validate(s.comment), ctrl.addComment);

module.exports = router;
