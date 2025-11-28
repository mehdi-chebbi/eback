// routes/certificatRoutes.js
const express = require('express');
const router = express.Router();
const certificatController = require('../controllers/certificatController');
const { protect } = require("../middlewares/authMiddleware");
// Routes
router.post('/:idUser/:idFormation',protect, certificatController.createCertificat);
router.get('/',protect, certificatController.getAllCertificats);
router.get('/certif/:id',protect, certificatController.getCertificatById);
// Route pour obtenir les certificats par idFormation
router.get('/:idFormation',protect, certificatController.getCertifByIdFormation);
router.put('/:certifId/replacename',protect, certificatController.ScannerCertificat);
router.put('/:id', protect,certificatController.updateCertificat);
router.delete('/:id',protect, certificatController.deleteCertificat);
router.put('/:certif/:idFormation',protect,certificatController.updateCertifiedPersonValueByIdFormation);

module.exports = router;
