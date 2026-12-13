const router = require('express').Router();
const ctrl = require('../controllers/adminController');
const validate = require('../middleware/validate');
const { requireRole } = require('../middleware/auth');
const s = require('../validators/schemas');

// Every route in this file is admin-only (Core Maintainer)
router.use(requireRole('admin'));

router.get('/summary', ctrl.summary);
router.get('/games', ctrl.listGames);
router.patch('/games/:id/status', validate(s.gameStatus), ctrl.setGameStatus);
router.get('/users', ctrl.listUsers);
router.patch('/users/:id/role', validate(s.roleChange), ctrl.setUserRole);
router.get('/activity', ctrl.activity);

module.exports = router;
