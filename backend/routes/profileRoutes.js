const router = require('express').Router();
const authGuard = require('../middleware/authGuard');
const { getMyProfile, updateMyProfile } = require('../controllers/profileController');

router.use(authGuard);
router.get('/', getMyProfile);
router.put('/', updateMyProfile);

module.exports = router;
