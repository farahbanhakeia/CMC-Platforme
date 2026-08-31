const PlanningAuditLog = require("../../../models/PlanningAuditLog");

async function logPlanningAction({
  planningId,
  departementId,
  action,
  user = null,
  ancienneValeur = null,
  nouvelleValeur = null,
  motif = null,
  metadata = null
}) {
  const utilisateurNom = user?.nom || user?.email || null;

  return PlanningAuditLog.create({
    planning: planningId,
    departement: departementId,
    action,
    utilisateur: user?.id || user?._id || null,
    utilisateurNom,
    ancienneValeur,
    nouvelleValeur,
    motif,
    metadata
  });
}

async function getPlanningAuditLog(planningId, limit = 100) {
  return PlanningAuditLog.find({ planning: planningId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
}

module.exports = {
  logPlanningAction,
  getPlanningAuditLog
};
