const router = require('express').Router();
const ctrl = require('../controllers/miscController');
const { requireRole } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

router.get('/modules', ctrl.listModules);
router.post('/uploads/images', requireRole('developer', 'admin'), uploadImage, ctrl.uploadImage);
router.get('/images/:id', ctrl.getImage);

module.exports = router;
