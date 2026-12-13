const router = require('express').Router();
const ctrl = require('../controllers/analyticsController');

router.get('/', ctrl.overview);

module.exports = router;
