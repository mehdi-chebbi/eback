const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const {
    getQuizById,
    deleteQuiz
} = require("../controllers/QuizController");

router.get("/:id",protect, getQuizById);
router.delete("/supprimer/:id",protect, deleteQuiz);


module.exports = router;

