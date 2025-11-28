const mongoose = require("mongoose");

const EvaluationSchema = new mongoose.Schema({
  titre: { type: String, required: true },
  quizzes: [{ type: mongoose.Schema.Types.ObjectId, ref: "Quiz" }],
  scoreMinimum: { type: Number, required: true }
});

module.exports = mongoose.model("Evaluation", EvaluationSchema);
