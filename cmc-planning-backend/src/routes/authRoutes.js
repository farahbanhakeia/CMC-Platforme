const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");

// ===================== DEBUG (optionnel)
console.log("AUTH CONTROLLER:", authController);

// ===================== ROUTES AUTH
router.post("/login", authController.login);
router.post("/register", authController.register);

module.exports = router;