const express=require("express");

const router=express.Router();


const controller =
require("../controllers/disponibiliteSalleController");


const departementMiddleware =
require("../middleware/departementMiddleware");



router.use(departementMiddleware);



router.get(
"/",
controller.getAll
);



router.get(
"/occupation",
controller.getOccupation
);



router.post(
"/",
controller.create
);



router.delete(
"/:id",
controller.remove
);



module.exports=router;