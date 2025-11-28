// routes/avisRoutes.js
const express = require('express');
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const avisController = require('../controllers/AvisController');

router.post('/',protect, avisController.creerAvis);
router.get('/',protect, avisController.listerAvis);
router.delete('/avis/:id',protect, avisController.deleteAvis);
router.put('/avis/:id', protect,avisController.updateAvis);
router.get('/avis/utilisateur/:id',protect, avisController.getAvisByIDUser);


module.exports = router;