const express = require("express");
const controller = require("../controllers/planning.controller");
const { requireAdmin } = require("../middleware/planningPermissionMiddleware");
const { requirePlanningManager } = require("../middleware/planningPermissionMiddleware");

const router = express.Router();

router.get("/", controller.getPlanning);
router.post("/generate", requirePlanningManager, controller.generatePlanning);
router.get("/status", controller.getStatus);
router.get("/active", controller.getActiveConsultation);
router.get("/dashboard", controller.getDashboard);
router.get("/progression", controller.getProgression);
router.get("/drafts", controller.getDrafts);
router.get("/archives", controller.getArchives);
router.get("/archives/:id", controller.getArchive);
router.get("/trash", requireAdmin, controller.getTrash);
router.get("/:id/validate", controller.validatePlanning);
router.get("/:id/audit", controller.getAuditLog);
router.post("/:id/activate", requirePlanningManager, controller.activatePlanning);
router.post("/:id/cancel", requirePlanningManager, controller.cancelPlanning);
router.get("/:id/export.xlsx", controller.exportExcel);
router.post("/:id/restore", requireAdmin, controller.restorePlanning);
router.delete("/:id/draft", controller.deleteDraft);
router.delete("/:id/soft", controller.softDeletePlanning);
router.delete("/:id/permanent", requireAdmin, controller.permanentDelete);
router.delete("/clean", controller.cleanPlanning);
router.get("/:id", controller.getPlanningDetail);

module.exports = router;
