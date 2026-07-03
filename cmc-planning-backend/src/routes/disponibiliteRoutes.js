const express = require("express");
const router = express.Router();

const ctrl = require("../controllers/disponibiliteController");
const middlewareDepartement = require("../middleware/departementMiddleware");

// 🔥 ICI LA LIGNE QUI MANQUE
router.use(middlewareDepartement);

router.get("/", ctrl.getAll);
router.post("/", ctrl.create);
router.put("/:id", ctrl.update);
router.delete("/:id", ctrl.remove);

module.exports = router;