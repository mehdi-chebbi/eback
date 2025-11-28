const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const {
    inscrireUtilisateurFormation,
    getFormationsForUtilisateur,
    checkParticipation,
    deleteParticipation,
    updateStatutParticipation
} = require("../controllers/ParticipationController");

// Route pour inscrire un utilisateur à une formation
router.post("/inscription/:utilisateurId/:formationId",protect, inscrireUtilisateurFormation);

// Route pour récupérer les formations d'un utilisateur
router.get("/formations/:utilisateurId",protect, getFormationsForUtilisateur);

// Route pour mettre à jour le statut de la participation
router.put("/participation/:participationId",protect, updateStatutParticipation);

router.get('/check/:userId/:formationId',protect, checkParticipation);
router.delete('/desinscription/:utilisateurId/:formationId',protect, deleteParticipation);



module.exports = router;
