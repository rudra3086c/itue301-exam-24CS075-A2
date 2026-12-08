/**
 * authorize(...roles) – role-based access control.
 * Must be used after authGuard (requires req.user).
 * Returns 403 if req.user.role is not in the allowed roles list.
 */
function authorize(...roles) {
  return function (req, res, next) {
    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ success: false, message: 'Forbidden: insufficient role' });
    }
    next();
  };
}

module.exports = authorize;
