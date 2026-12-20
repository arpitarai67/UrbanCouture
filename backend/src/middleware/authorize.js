// Must run AFTER authenticate, which sets req.user
export const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role)
    ? next()
    : res.status(403).json({ success: false, message: "Forbidden" });