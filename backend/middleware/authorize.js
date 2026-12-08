const httpError = require('../utils/httpError');

// Use after authGuard: authorize('doctor') allows only doctors.
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(httpError(403, 'You do not have permission to perform this action'));
  }
  next();
};

module.exports = authorize;
