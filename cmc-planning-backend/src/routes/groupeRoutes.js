const express = require("express");
const router = express.Router();

const controller = require("../controllers/groupeController");
const departementMiddleware = require("../middleware/departementMiddleware");

router.use(departementMiddleware);

router.get("/", controller.getAll);
router.post("/", controller.create);
router.put("/:id", controller.update);
router.delete("/:id", controller.remove);
router.get("/:id", controller.getOne);
module.exports = router;