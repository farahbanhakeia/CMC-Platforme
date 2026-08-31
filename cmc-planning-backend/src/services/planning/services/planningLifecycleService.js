const Planning = require("../../../models/Planning");
const Seance = require("../../../models/Seance");
const {
  PLANNING_STATES,
  ACTIVE_STATES,
  ARCHIVED_STATES,
  NOT_DELETED_FILTER,
  isActiveState,
  isDraftState,
  isReadonlyState,
  normalizePlanningState
} = require("../constants/planningStates");
const { logPlanningAction } = require("./planningAuditService");
const { validatePlanningSessions } = require("./planningConflictService");

function idOf(value) {
  return value && (value._id || value.id || value);
}

function userLabel(user) {
  return user?.nom || user?.email || "Système";
}

function notDeletedFilter(extra = {}) {
  return { ...NOT_DELETED_FILTER, ...extra };
}

async function findPlanningById(planningId, departementId) {
  return Planning.findOne({
    _id: planningId,
    departement: departementId,
    ...NOT_DELETED_FILTER
  });
}

async function ensureSingleActivePlanning(planning, excludeId = null) {
  const filter = {
    departement: planning.departement,
    anneeAcademique: planning.anneeAcademique,
    semestre: planning.semestre,
    etat: { $in: ACTIVE_STATES },
    ...NOT_DELETED_FILTER
  };

  if (excludeId) filter._id = { $ne: excludeId };

  const existing = await Planning.findOne(filter);
  if (existing) {
    const error = new Error(
      `Un planning actif existe déjà pour ${planning.anneeAcademique} · ${planning.semestre}.`
    );
    error.code = "ACTIVE_PLANNING_EXISTS";
    throw error;
  }
}

async function activatePlanning({ planningId, departementId, user, allowWarnings = false }) {
  const planning = await findPlanningById(planningId, departementId);
  if (!planning) {
    const error = new Error("Planning introuvable");
    error.code = "PLANNING_NOT_FOUND";
    throw error;
  }

  if (!isDraftState(planning.etat)) {
    const error = new Error("Seul un brouillon peut être activé");
    error.code = "INVALID_STATE";
    throw error;
  }

  const sessions = await Seance.find({ planning: planning._id })
    .populate("groupe module formateur salle")
    .lean();

  const validation = await validatePlanningSessions(planning, sessions);
  if (!validation.valid) {
    const error = new Error("Des conflits bloquants empêchent l'activation");
    error.code = "VALIDATION_FAILED";
    error.validation = validation;
    error.planningStatus = PLANNING_STATES.BROUILLON;
    throw error;
  }

  if (!allowWarnings && validation.warnings.length) {
    const error = new Error("Des avertissements nécessitent une confirmation");
    error.code = "VALIDATION_WARNINGS";
    error.validation = validation;
    throw error;
  }

  await ensureSingleActivePlanning(planning, planning._id);

  const now = new Date();
  const previousState = planning.etat;

  await Planning.updateOne(
    { _id: planning._id },
    {
      $set: {
        etat: PLANNING_STATES.ACTIF,
        activeLe: now,
        demarreLe: planning.demarreLe || now,
        modifiePar: idOf(user),
        conflitsDetectes: validation.summary.errors
      }
    }
  );

  await logPlanningAction({
    planningId: planning._id,
    departementId,
    action: "PLANNING_ACTIVE",
    user,
    ancienneValeur: previousState,
    nouvelleValeur: PLANNING_STATES.ACTIF,
    metadata: { validation: validation.summary }
  });

  return Planning.findById(planning._id);
}

async function cancelPlanning({ planningId, departementId, user, motif }) {
  const planning = await findPlanningById(planningId, departementId);
  if (!planning) {
    const error = new Error("Planning introuvable");
    error.code = "PLANNING_NOT_FOUND";
    throw error;
  }

  if (!isActiveState(planning.etat)) {
    const error = new Error("Seul un planning actif peut être annulé");
    error.code = "INVALID_STATE";
    throw error;
  }

  const now = new Date();
  await Planning.updateOne(
    { _id: planning._id },
    {
      $set: {
        etat: PLANNING_STATES.ANNULE,
        annuleLe: now,
        annulePar: idOf(user),
        motifAnnulation: motif || null,
        modifiePar: idOf(user)
      }
    }
  );

  await logPlanningAction({
    planningId: planning._id,
    departementId,
    action: "PLANNING_ANNULE",
    user,
    ancienneValeur: planning.etat,
    nouvelleValeur: PLANNING_STATES.ANNULE,
    motif
  });

  return Planning.findById(planning._id);
}

async function markPlanningCompleted(planning, summary) {
  const now = new Date();
  await Planning.updateOne(
    { _id: planning._id },
    {
      $set: {
        etat: PLANNING_STATES.TERMINE,
        termineLe: now,
        dateFinReelle: now,
        modifiePar: null
      }
    }
  );

  await logPlanningAction({
    planningId: planning._id,
    departementId: planning.departement,
    action: "PLANNING_TERMINE",
    user: { nom: "Système" },
    nouvelleValeur: PLANNING_STATES.TERMINE,
    metadata: summary
  });

  return archivePlanning(await Planning.findById(planning._id), { automatic: true });
}

async function archivePlanning(planning, { user = null, automatic = false } = {}) {
  if (!planning) return null;

  const now = new Date();
  await Planning.updateOne(
    { _id: planning._id },
    {
      $set: {
        etat: PLANNING_STATES.ARCHIVE,
        archiveLe: now,
        dateFinReelle: planning.dateFinReelle || planning.termineLe || now
      }
    }
  );

  await logPlanningAction({
    planningId: planning._id,
    departementId: planning.departement,
    action: automatic ? "PLANNING_ARCHIVE_AUTO" : "PLANNING_ARCHIVE",
    user: user || { nom: "Système" },
    ancienneValeur: planning.etat,
    nouvelleValeur: PLANNING_STATES.ARCHIVE
  });

  return Planning.findById(planning._id);
}

async function softDeletePlanning({ planningId, departementId, user, reason }) {
  const planning = await findPlanningById(planningId, departementId);
  if (!planning) {
    const error = new Error("Planning introuvable");
    error.code = "PLANNING_NOT_FOUND";
    throw error;
  }

  if (isActiveState(planning.etat)) {
    const error = new Error(
      "Impossible de supprimer directement un planning actif. Annulez-le d'abord."
    );
    error.code = "ACTIVE_DELETE_FORBIDDEN";
    throw error;
  }

  if (!isDraftState(planning.etat) && !isReadonlyState(planning.etat)) {
    const error = new Error("Ce planning ne peut pas être supprimé");
    error.code = "INVALID_STATE";
    throw error;
  }

  const now = new Date();
  await Planning.updateOne(
    { _id: planning._id },
    {
      $set: {
        deletedAt: now,
        deletedBy: idOf(user),
        deletionReason: reason || null,
        modifiePar: idOf(user)
      }
    }
  );

  await logPlanningAction({
    planningId: planning._id,
    departementId,
    action: "PLANNING_SOFT_DELETE",
    user,
    motif: reason
  });

  return { deleted: true, planningId };
}

async function deleteDraftPlanning({ planningId, departementId, user }) {
  const planning = await findPlanningById(planningId, departementId);
  if (!planning) {
    const error = new Error("Brouillon introuvable");
    error.code = "PLANNING_NOT_FOUND";
    throw error;
  }

  if (!isDraftState(planning.etat)) {
    const error = new Error("Seuls les brouillons peuvent être supprimés définitivement");
    error.code = "INVALID_STATE";
    throw error;
  }

  await Seance.deleteMany({ planning: planning._id });
  await logPlanningAction({
    planningId: planning._id,
    departementId,
    action: "BROUILLON_SUPPRIME",
    user
  });
  await Planning.deleteOne({ _id: planning._id });

  return { deleted: true, seancesRemoved: true };
}

async function restorePlanning({ planningId, departementId, user }) {
  const planning = await Planning.findOne({
    _id: planningId,
    departement: departementId,
    deletedAt: { $ne: null }
  });

  if (!planning) {
    const error = new Error("Planning supprimé introuvable");
    error.code = "PLANNING_NOT_FOUND";
    throw error;
  }

  await Planning.updateOne(
    { _id: planning._id },
    {
      $set: {
        deletedAt: null,
        deletedBy: null,
        deletionReason: null,
        modifiePar: idOf(user)
      }
    }
  );

  await logPlanningAction({
    planningId: planning._id,
    departementId,
    action: "PLANNING_RESTORE",
    user
  });

  return Planning.findById(planning._id);
}

async function permanentDeletePlanning({ planningId, departementId, user, confirmation }) {
  if (confirmation !== "SUPPRIMER") {
    const error = new Error("Confirmation invalide. Saisissez SUPPRIMER.");
    error.code = "CONFIRMATION_REQUIRED";
    throw error;
  }

  const planning = await Planning.findOne({
    _id: planningId,
    departement: departementId,
    deletedAt: { $ne: null }
  });

  if (!planning) {
    const error = new Error("Planning introuvable dans la corbeille");
    error.code = "PLANNING_NOT_FOUND";
    throw error;
  }

  await Seance.deleteMany({ planning: planning._id });
  await logPlanningAction({
    planningId: planning._id,
    departementId,
    action: "PLANNING_DELETE_PERMANENT",
    user
  });
  await Planning.deleteOne({ _id: planning._id });

  return { deleted: true };
}

async function replaceDraft({ planningId, departementId, user }) {
  const planning = await findPlanningById(planningId, departementId);
  if (!planning || !isDraftState(planning.etat)) {
    const error = new Error("Brouillon introuvable");
    error.code = "PLANNING_NOT_FOUND";
    throw error;
  }

  await Seance.deleteMany({ planning: planning._id });
  await logPlanningAction({
    planningId: planning._id,
    departementId,
    action: "BROUILLON_REMPLACE",
    user
  });

  return planning;
}

async function markReplaced({ planningId, replacedBy, user }) {
  await Planning.updateOne(
    { _id: planningId },
    {
      $set: {
        etat: PLANNING_STATES.REMPLACE,
        remplacePar: replacedBy,
        modifiePar: idOf(user)
      }
    }
  );
}

async function getDraftPlannings(departementId) {
  const plannings = await Planning.find({
    departement: departementId,
    etat: PLANNING_STATES.BROUILLON,
    ...NOT_DELETED_FILTER
  })
    .sort({ updatedAt: -1 })
    .lean();

  return enrichPlanningSummaries(plannings);
}

async function getTrashPlannings(departementId) {
  const plannings = await Planning.find({
    departement: departementId,
    deletedAt: { $ne: null }
  })
    .sort({ deletedAt: -1 })
    .lean();

  return enrichPlanningSummaries(plannings);
}

async function enrichPlanningSummaries(plannings) {
  const ids = plannings.map((planning) => planning._id);
  if (!ids.length) return [];

  const counts = await Seance.aggregate([
    { $match: { planning: { $in: ids } } },
    {
      $group: {
        _id: "$planning",
        seances: { $sum: 1 },
        groupes: { $addToSet: "$groupe" },
        modules: { $addToSet: "$module" }
      }
    }
  ]);

  const byPlanning = new Map(counts.map((item) => [String(item._id), item]));

  return plannings.map((planning) => {
    const count = byPlanning.get(String(planning._id));
    return {
      ...planning,
      etat: normalizePlanningState(planning.etat),
      seances: count?.seances || 0,
      groupes: count?.groupes?.length || 0,
      modules: count?.modules?.length || 0
    };
  });
}

async function getPlanningVersions(departementId, anneeAcademique, semestre) {
  return Planning.find({
    departement: departementId,
    anneeAcademique,
    semestre,
    ...NOT_DELETED_FILTER
  })
    .sort({ version: -1 })
    .lean();
}

module.exports = {
  findPlanningById,
  activatePlanning,
  cancelPlanning,
  markPlanningCompleted,
  archivePlanning,
  softDeletePlanning,
  deleteDraftPlanning,
  restorePlanning,
  permanentDeletePlanning,
  replaceDraft,
  markReplaced,
  getDraftPlannings,
  getTrashPlannings,
  enrichPlanningSummaries,
  getPlanningVersions,
  ensureSingleActivePlanning,
  notDeletedFilter,
  userLabel
};
