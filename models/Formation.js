const mongoose = require("mongoose");

const FormationSchema = new mongoose.Schema({
  titre: { type: String },
  description: { type: String},
  thematique: { type: String },
  departement: { type: String },
  photo: { type: String },
  videoIntroduction: { type: String },
  ressource: [{ type: String }],
  duree: { type: String },
  modules: [{ type: mongoose.Schema.Types.ObjectId, ref: "Module" , default: []}],
  responsable: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  activite : {type :String},
  quiz: [{ type: mongoose.Schema.Types.ObjectId, ref: "Quiz" , default: []}]

});

module.exports = mongoose.model("Formation", FormationSchema);
