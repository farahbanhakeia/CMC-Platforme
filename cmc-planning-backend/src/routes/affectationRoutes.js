const router = require("express").Router();
const departmentMiddleware = require("../middleware/departementMiddleware");

const {
  getAffectationsByDepartement
} = require("../controllers/affectationController");

router.get(
  "/",
  departmentMiddleware, // 🔥 IMPORTANT
  getAffectationsByDepartement
);

module.exports = router;