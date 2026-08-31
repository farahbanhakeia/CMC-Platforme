const { PLANNING_STATES } = require("../services/planning/constants/planningStates");

function requireAdmin(req, res, next) {
  if (req.user?.role === "admin") return next();
  return res.status(403).json({ message: "Accès réservé aux administrateurs" });
}

function requirePlanningManager(req, res, next) {
  if (["admin", "user"].includes(req.user?.role)) return next();
  return res.status(403).json({ message: "Permissions insuffisantes" });
}

function canActivatePlanning(req) {
  return req.user?.role === "admin" || req.user?.role === "user";
}

function canDeletePermanently(req) {
  return req.user?.role === "admin";
}

module.exports = {
  requireAdmin,
  requirePlanningManager,
  canActivatePlanning,
  canDeletePermanently,
  PLANNING_STATES
};
