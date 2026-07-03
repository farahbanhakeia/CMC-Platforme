const express = require("express");
const router = express.Router();

const controller = require("../controllers/formateurController");
const departementMiddleware = require("../middleware/departementMiddleware");

router.use(departementMiddleware);

router.get("/", controller.getAll);
router.get("/:id", controller.getOne);
router.post("/", controller.create);
router.put("/:id", controller.update);
router.delete("/:id", controller.remove);

router.post("/:id/module", controller.addModule);
router.post("/:id/groupe", controller.addGroupe);

router.delete("/:id/module", controller.removeModule);
router.delete("/:id/groupe", controller.removeGroupe);

module.exports = router;