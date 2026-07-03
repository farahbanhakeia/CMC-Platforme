const express = require("express");
const router = express.Router();

const controller = require("../controllers/filiereController");
const authDep = require("../middleware/departementMiddleware");

router.use(authDep);

router.get("/", controller.getAll);
router.post("/", controller.create);
router.put("/:id", controller.update);
router.delete("/:id", controller.remove);

module.exports = router;