const router = require('express').Router();
const ctrl = require('../controllers/changelogController');
const validate = require('../middleware/validate');
const { requireRole } = require('../middleware/auth');
const s = require('../validators/schemas');

const admin = requireRole('admin');

router.get('/', ctrl.list);
router.post('/webhook', ctrl.webhook); // authenticated by GitHub's HMAC signature, not a JWT
router.post('/sync', admin, ctrl.sync);
router.get('/sync/status', admin, ctrl.syncStatus);
router.post('/', admin, validate(s.changelog), ctrl.create);
router.put('/:id', admin, validate(s.changelog), ctrl.update);
router.delete('/:id', admin, ctrl.remove);

module.exports = router;
