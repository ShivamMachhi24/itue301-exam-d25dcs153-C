const router = require('express').Router();
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const c = require('../controllers/appointmentController');

router.use(authGuard); // every appointment route needs a valid token

router.post('/', authorize('patient'), validateAppointment, c.bookAppointment);
router.get('/', authorize('doctor'), c.allAppointments);
router.get('/my', authorize('patient'), c.myAppointments);
router.patch('/:id/cancel', c.cancelAppointment); // ownership checked in the controller
router.patch('/:id/status', authorize('doctor'), c.updateStatus);

module.exports = router;
