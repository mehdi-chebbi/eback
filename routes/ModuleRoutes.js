const express = require("express");
const router = express.Router();
const { AddModule ,deleteModule,updateModule } = require("../controllers/ModuleController");
const { protect } = require("../middlewares/authMiddleware");
// Route pour ajouter un module
router.post("/AjouterModule/:formationId",protect, AddModule);
router.delete("/delete/:formationId/:moduleId",protect, deleteModule);
router.put("/update/:moduleId",protect,updateModule);

module.exports = router;
