const Quiz = require("../models/Quiz");
const getQuizById = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: "Quiz non trouvé" });
    }
    res.status(200).json(quiz);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

const deleteQuiz = async (req, res) => {
  try {
    // Recherche du quiz par son ID
    const quiz = await Quiz.findByIdAndDelete(req.params.id);

    // Si aucun quiz n'est trouvé avec cet ID
    if (!quiz) {
      return res.status(404).json({ message: "Quiz non trouvé" });
    }

    // Réponse de succès si le quiz a été supprimé
    res.status(200).json({ message: "Quiz supprimé avec succès" });
  } catch (error) {
    // Gestion des erreurs serveur
    res.status(500).json({ message: "Erreur serveur", error });
  }
};


module.exports = {getQuizById,deleteQuiz};
