const jwt = require('jsonwebtoken');
const httpError = require('../utils/httpError');

// Verifies "Authorization: Bearer <token>" and sets req.user = { id, role }.
const authGuard = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(httpError(401, 'Authentication token missing'));

  try {
    const { id, role } = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id, role };
    next();
  } catch {
    next(httpError(401, 'Invalid or expired token'));
  }
};

module.exports = authGuard;
