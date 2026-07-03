const router = require("express").Router();
const ctrl = require("../controllers/globalController");

router.get("/dropdown", ctrl.getDropdown);
router.post("/check-conflict", ctrl.checkConflict);

module.exports = router;