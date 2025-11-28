const mongoose = require('mongoose');

const certifSchema = new mongoose.Schema({
  idApprenant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  idFormation: { type: mongoose.Schema.Types.ObjectId, ref: "Formation", required: true },
  titre: { type: String, required: true },
  directeur: { type: String },
  dateObtention: { type: Date, default: Date.now },
  ModelImage: { type: String },
  BackgroundImage: { type: String },

  // 🗺️ Nouveau champ : références textuelles
  references: {
    type: Map,
    of: new mongoose.Schema({
      valeur: { type: String },
      x: { type: Number },
      y: { type: Number }
    }, { _id: false }),
    required: true
  },

  // 🖼️ Nouveau champ : logos avec coordonnées
  logos: {
    type: Map,
    of: new mongoose.Schema({
      url: { type: String },
      x: { type: Number },
      y: { type: Number }
    }, { _id: false }),
    required: true
  }
});

module.exports = mongoose.model('Certificat', certifSchema);
