const express = require("express");
const { registerUser, loginUser, getUsers,getUserDetails,logoutUser,updateUserPhoto,updateUser,deleteUser, forgotPassword, verifyResetCode, resetPassword, LanguePrefence, LangueGET, emailCheck, toggleUserStatus, updateAvancement, findProgresByIdModuleIdLecon, findProgresByIdUser, updateQuizezAvancement, updateQuizEvaluation, getQuizzes, getUserFormationsWithProgress, getUserEvaluationsWithDetails  } = require("../controllers/userController");
const { protect } = require("../middlewares/authMiddleware");
const router = express.Router();

const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Vérifier si le dossier "uploads" existe, sinon le créer
const uploadDir = "./uploads/";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// Configuration de Multer pour stocker les images
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname)); // Nom unique pour chaque fichier
  }
});
const upload = multer({ storage });
//router.get("/",protect, getUsers);

router.post("/register", upload.single("photo"), registerUser);
router.post("/login", loginUser);
router.post("/logout",logoutUser); 
router.get("/",protect, getUsers);

router.put("/avancement/:userId/:leconId/:moduleId" ,protect,updateAvancement)
router.get('/progres/:userId/:moduleId/:leconId',protect, findProgresByIdModuleIdLecon);
router.get("/check-email", emailCheck);
router.put("/:id",protect, updateUser);
router.get("/progresUser/:userId",protect, findProgresByIdUser);
router.get("/getQuizzes/:userId/:formationId",protect, getQuizzes);
router.delete("/:id",protect, deleteUser);
// Dans votre fichier de routes (ex: userRoutes.js)
// Dans userRoutes.js
router.put('/update-quiz-evaluation/:userId',protect, updateQuizEvaluation);
router.get("/:userId",protect, getUserDetails);
router.post("/forgot-password", forgotPassword);
router.post("/verify-reset-code", verifyResetCode);
router.post("/reset-password", resetPassword);
router.post("/LangueGet",protect, LangueGET);
router.post("/Langue",protect, LanguePrefence);
router.patch('/:id/toggle-status', toggleUserStatus);
router.patch('/:id/update-photo',protect, updateUserPhoto);
router.get("/:userId/formation",protect, getUserFormationsWithProgress);
router.get('/users/:userId/evaluations',protect, getUserEvaluationsWithDetails);
module.exports = router;
