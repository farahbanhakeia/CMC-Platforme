const express = require("express");
const router = express.Router();
const seanceController = require("../controllers/seance.controller");

// CRUD classique
router.get("/", seanceController.getAll);
router.get("/:id", seanceController.getById);
router.post("/", seanceController.create);
router.put("/:id", seanceController.update);
router.delete("/:id", seanceController.delete);

module.exports = router;