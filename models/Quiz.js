const mongoose = require("mongoose");

const QuizSchema = new mongoose.Schema({
  titre: { type: String},
  questions: [
    {
      text: { type: String }, // Question
      options: [{ type: String}], // Options de réponse
      correctOption: { type: Number } // Index de la réponse correcte
    }
  ] })

module.exports = mongoose.model("Quiz", QuizSchema);
