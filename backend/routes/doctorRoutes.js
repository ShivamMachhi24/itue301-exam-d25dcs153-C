const router = require('express').Router();
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { listDoctors, toggleAvailability } = require('../controllers/doctorController');

router.get('/', listDoctors);
router.patch('/:id', authGuard, authorize('doctor'), toggleAvailability);

module.exports = router;
