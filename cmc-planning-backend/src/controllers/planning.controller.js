const planningService = require("../services/planning");
const ExcelJS = require("exceljs");
const Planning = require("../models/Planning");
const Seance = require("../models/Seance");
const { synchroniserAffectations } = require("../services/affectationSyncService");
const {
  requireAdmin,
  requirePlanningManager,
  canDeletePermanently
} = require("../middleware/planningPermissionMiddleware");

function requireDepartment(req, res) {
  if (req.departementId) return true;
  res.status(400).json({ message: "Département non sélectionné" });
  return false;
}

function actor(req) {
  return {
    id: req.user?.id,
    nom: req.user?.nom,
    email: req.user?.email,
    role: req.user?.role
  };
}

function sendPlanningError(res, error, label) {
  console.error(`${label}:`, error);

  const statusMap = {
    ACTIVE_PLANNING: 409,
    ACTIVE_PLANNING_EXISTS: 409,
    PLANNING_NOT_FOUND: 404,
    ARCHIVE_NOT_FOUND: 404,
    VALIDATION_FAILED: 409,
    VALIDATION_WARNINGS: 409,
    INVALID_STATE: 409,
    ACTIVE_DELETE_FORBIDDEN: 409,
    CONFIRMATION_REQUIRED: 400,
    NO_DRAFT: 404,
    INVALID_SELECTION: 400
  };

  const status = statusMap[error.code] || 500;

  const response = {
    success: false,
    message: error.message || "Erreur serveur",
    code: error.code || null,
    validation: error.validation || null,
    details: error.details || null
  };

  if (error.code === "VALIDATION_FAILED") {
    response.activated = false;
    response.status = error.planningStatus || "BROUILLON";
    response.blockingConflicts = error.validation?.errors || [];
  }

  return res.status(status).json(response);
}

exports.generatePlanning = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    const dateDebut = req.body?.dateDebut || new Date();
    const semestre = req.body?.semestre || "S1";
    const mode = req.body?.mode || "new_draft";
    const replaceDraftId = req.body?.replaceDraftId || null;
    const selection = req.body?.selection;

    await synchroniserAffectations({ departementId: req.departementId });
    const result = await planningService.generatePlanning({
      departementId: req.departementId,
      dateDebut,
      semestre,
      selection,
      user: actor(req),
      mode,
      replaceDraftId
    });

    return res.status(201).json({
      message: "Brouillon de planning généré avec succès",
      planning: result.planning,
      semaines: result.semaines,
      count: result.seances.length,
      validation: result.validation,
      // Liste informative (non bloquante) : formateurs sans disponibilité
      // renseignée pour lesquels un créneau a été choisi automatiquement.
      teachersWithoutAvailability: result.teachersWithoutAvailability || [],
      data: result.seances
    });
  } catch (error) {
    return sendPlanningError(res, error, "GENERATE PLANNING ERROR");
  }
};

exports.getPlanning = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    const planningId = req.query.planningId || null;
    return res.json(await planningService.getPlanning(req.departementId, planningId));
  } catch (error) {
    return sendPlanningError(res, error, "GET PLANNING ERROR");
  }
};

exports.getStatus = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    return res.json(await planningService.getPlanningStatus(req.departementId));
  } catch (error) {
    return sendPlanningError(res, error, "GET PLANNING STATUS ERROR");
  }
};

exports.getActiveConsultation = async (req, res) => {
  if (!requireDepartment(req, res)) return;
  try {
    return res.json(await planningService.getActivePlanningConsultation(req.departementId));
  } catch (error) {
    return sendPlanningError(res, error, "GET ACTIVE PLANNINGS ERROR");
  }
};

exports.exportExcel = async (req, res) => {
  if (!requireDepartment(req, res)) return;
  try {
    const planning = await Planning.findOne({ _id: req.params.id, departement: req.departementId, deletedAt: null });
    if (!planning) return res.status(404).json({ message: "Planning introuvable" });
    const seances = await Seance.find({ planning: planning._id }).sort({ date: 1, heureDebut: 1 })
      .populate("groupe module formateur salle").lean();
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "CMC Planning";
    const sheet = workbook.addWorksheet("Emploi du temps");
    sheet.columns = [
      { header: "Date", key: "date", width: 14 }, { header: "Jour", key: "jour", width: 14 },
      { header: "Début", key: "debut", width: 12 }, { header: "Fin", key: "fin", width: 12 },
      { header: "Groupe", key: "groupe", width: 18 }, { header: "Module", key: "module", width: 30 },
      { header: "Code", key: "code", width: 14 }, { header: "Formateur", key: "formateur", width: 28 },
      { header: "Salle", key: "salle", width: 16 }, { header: "Durée (h)", key: "duree", width: 14 }, { header: "Statut", key: "statut", width: 14 }
    ];
    sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E4F91" } };
    seances.forEach((s) => sheet.addRow({ date: new Date(s.date).toLocaleDateString("fr-FR"), jour: s.jour, debut: s.start || s.heureDebut, fin: s.end || s.heureFin, groupe: s.groupe?.nom_groupe, module: s.module?.nom, code: s.module?.abbreviation, formateur: [s.formateur?.prenom_formateur, s.formateur?.nom_formateur].filter(Boolean).join(" "), salle: s.salle?.numero || s.salle?.nom, duree: Number(s.duree || 0) / 60, statut: s.etat }));
    sheet.autoFilter = "A1:K1";
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename=planning-${planning._id}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    return sendPlanningError(res, error, "EXPORT EXCEL ERROR");
  }
};

exports.getDashboard = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    return res.json(await planningService.getDashboard(req.departementId));
  } catch (error) {
    return sendPlanningError(res, error, "GET DASHBOARD ERROR");
  }
};

exports.getProgression = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    return res.json(
      await planningService.getProgression(
        req.departementId,
        req.query.semaine,
        req.query.planningId
      )
    );
  } catch (error) {
    return sendPlanningError(res, error, "GET PROGRESSION ERROR");
  }
};

exports.getDrafts = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    return res.json(await planningService.getDraftPlannings(req.departementId));
  } catch (error) {
    return sendPlanningError(res, error, "GET DRAFTS ERROR");
  }
};

exports.getPlanningDetail = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    return res.json(
      await planningService.getPlanningById(req.departementId, req.params.id)
    );
  } catch (error) {
    return sendPlanningError(res, error, "GET PLANNING DETAIL ERROR");
  }
};

exports.validatePlanning = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    return res.json(
      await planningService.validatePlanningConflicts(req.departementId, req.params.id)
    );
  } catch (error) {
    return sendPlanningError(res, error, "VALIDATE PLANNING ERROR");
  }
};

exports.activatePlanning = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    const planning = await planningService.activatePlanning({
      planningId: req.params.id,
      departementId: req.departementId,
      user: actor(req),
      allowWarnings: Boolean(req.body?.allowWarnings)
    });

    return res.json({
      message: "Planning activé avec succès",
      planning
    });
  } catch (error) {
    return sendPlanningError(res, error, "ACTIVATE PLANNING ERROR");
  }
};

exports.cancelPlanning = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    const planning = await planningService.cancelPlanning({
      planningId: req.params.id,
      departementId: req.departementId,
      user: actor(req),
      motif: req.body?.motif
    });

    return res.json({
      message: "Planning annulé",
      planning
    });
  } catch (error) {
    return sendPlanningError(res, error, "CANCEL PLANNING ERROR");
  }
};

exports.deleteDraft = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    const result = await planningService.deleteDraftPlanning({
      planningId: req.params.id,
      departementId: req.departementId,
      user: actor(req)
    });

    return res.json({
      message: "Brouillon supprimé définitivement",
      ...result
    });
  } catch (error) {
    return sendPlanningError(res, error, "DELETE DRAFT ERROR");
  }
};

exports.softDeletePlanning = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    const result = await planningService.softDeletePlanning({
      planningId: req.params.id,
      departementId: req.departementId,
      user: actor(req),
      reason: req.body?.reason
    });

    return res.json({
      message: "Planning déplacé vers la corbeille",
      ...result
    });
  } catch (error) {
    return sendPlanningError(res, error, "SOFT DELETE ERROR");
  }
};

exports.getTrash = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    return res.json(await planningService.getTrashPlannings(req.departementId));
  } catch (error) {
    return sendPlanningError(res, error, "GET TRASH ERROR");
  }
};

exports.restorePlanning = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    const planning = await planningService.restorePlanning({
      planningId: req.params.id,
      departementId: req.departementId,
      user: actor(req)
    });

    return res.json({
      message: "Planning restauré",
      planning
    });
  } catch (error) {
    return sendPlanningError(res, error, "RESTORE PLANNING ERROR");
  }
};

exports.permanentDelete = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  if (!canDeletePermanently(req)) {
    return res.status(403).json({ message: "Suppression définitive réservée aux administrateurs" });
  }

  try {
    const result = await planningService.permanentDeletePlanning({
      planningId: req.params.id,
      departementId: req.departementId,
      user: actor(req),
      confirmation: req.body?.confirmation
    });

    return res.json({
      message: "Planning supprimé définitivement",
      ...result
    });
  } catch (error) {
    return sendPlanningError(res, error, "PERMANENT DELETE ERROR");
  }
};

exports.getAuditLog = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    const audit = await planningService.getPlanningAuditLog(req.params.id);
    return res.json(audit);
  } catch (error) {
    return sendPlanningError(res, error, "GET AUDIT ERROR");
  }
};

exports.getArchives = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    return res.json(
      await planningService.getArchivedPlannings(req.departementId, {
        anneeAcademique: req.query.anneeAcademique,
        semestre: req.query.semestre,
        etat: req.query.etat,
        sort: req.query.sort,
        search: req.query.search
      })
    );
  } catch (error) {
    return sendPlanningError(res, error, "GET PLANNING ARCHIVES ERROR");
  }
};

exports.getArchive = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    return res.json(
      await planningService.getArchivedPlanning(req.departementId, req.params.id)
    );
  } catch (error) {
    return sendPlanningError(res, error, "GET ARCHIVED PLANNING ERROR");
  }
};

exports.cleanPlanning = async (req, res) => {
  if (!requireDepartment(req, res)) return;

  try {
    const result = await planningService.cleanPlanning(req.departementId, actor(req));
    return res.json({
      message: "Brouillon supprimé avec succès",
      details: result
    });
  } catch (error) {
    return sendPlanningError(res, error, "CLEAN PLANNING ERROR");
  }
};

exports.requireAdmin = requireAdmin;
exports.requirePlanningManager = requirePlanningManager;
