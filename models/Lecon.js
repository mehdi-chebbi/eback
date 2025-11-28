const mongoose = require("mongoose");

const LeconSchema = new mongoose.Schema({
  titre: { type: String, required: true },
  contenu: { 
    type: String, // Contient soit du texte, soit l'URL d'un fichier
    required: true
  },
  type: { 
    type: String, 
    enum: ["text", "video", "PDF", "PPT"], 
    required: true 
  },
  extractedText: {
    type: String, // Stocke le texte extrait si c'est un PDF
    default: "", // Valeur par défaut vide
  },
  description : {
    type : String ,
    default: "",
  },
  progres: {
    type: Number, 
    default: 0
}

}, { timestamps: true });

module.exports = mongoose.model("Lecon", LeconSchema);
