const express = require("express");

const router = express.Router();



const seanceController =
require("../controllers/seance.controller");



const authMiddleware =
require("../middleware/authMiddleware");



const departementMiddleware =
require("../middleware/departementMiddleware");





// =====================================================
// GET ALL SEANCES
// GET /api/seances
// =====================================================


router.get(

    "/",

    authMiddleware,

    departementMiddleware,

    seanceController.getAll

);







// =====================================================
// GET ONE SEANCE
// GET /api/seances/:id
// =====================================================


router.get(

    "/:id",

    authMiddleware,

    departementMiddleware,

    seanceController.getOne

);







// =====================================================
// UPDATE SEANCE
// PUT /api/seances/:id
// =====================================================


router.put(

    "/:id",

    authMiddleware,

    departementMiddleware,

    seanceController.update

);







// =====================================================
// UPDATE SESSION STATUS
// PATCH /api/seances/:id/status
// =====================================================


router.patch(

    "/:id/status",

    authMiddleware,

    departementMiddleware,

    seanceController.update

);



// =====================================================
// DELETE SEANCE
// DELETE /api/seances/:id
// =====================================================


router.delete(

    "/:id",

    authMiddleware,

    departementMiddleware,

    seanceController.remove

);







module.exports = router;
