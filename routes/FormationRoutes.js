const express = require("express");
const { AddFormation ,updateQuizByIdFormation,getQuizByIdFormation,getModulesByIDFormation, upload,getQuizzesByFormationId, getFormations ,ajouterUnQuiz, getFormationById,UpdateFormation, deleteFormation, getFormationsWithModules } = require("../controllers/FormationController");
const { protect} = require("../middlewares/authMiddleware");
const { authorize} = require("../middlewares/authorize");
const router = express.Router();

// Route pour ajouter une formation
router.post("/AjouterFormation",protect, upload, AddFormation);
router.get("/formations",protect, getFormations); 
router.get("/:id",protect, getFormationById);
router.post('/formations/modules',protect, getFormationsWithModules);
router.delete("/delete/:id",protect, deleteFormation);
router.put("/update/:id", upload,protect, UpdateFormation);
router.post("/:formationId/quiz",protect, ajouterUnQuiz);
router.get("/quizList/:idformation",protect, getQuizzesByFormationId);
router.put("/formationsQuizUpdate/:idformation/:idquiz",protect, updateQuizByIdFormation);
router.get("/modulesList/:id", protect,getModulesByIDFormation);
router.get('/:id/quiz',protect, getQuizByIdFormation);
module.exports = router;
