// models/Avis.js
const mongoose = require('mongoose');

const avisSchema = new mongoose.Schema({
  utilisateur: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User', // Référence à un modèle User si vous avez un système d'utilisateurs
    required: true
  },
  evaluation: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
    validate: {
      validator: Number.isInteger,
      message: 'L\'évaluation doit être un entier entre 1 et 5'
    }
  },
  commentaire: {
    type: String,
    required: true,
    trim: true,
    maxlength: 7500
  },
  dateCreation: {
    type: Date,
    default: Date.now
  },
  statut: {
    type: String,
    enum: ['en_attente', 'approuve', 'rejete'],
    default: 'en_attente'
  },
  // Vous pouvez ajouter d'autres champs si nécessaire
  metadonnees: {
    ip: String,
    navigateur: String
  }
});

// Index pour améliorer les performances de recherche
avisSchema.index({ utilisateur: 1, dateCreation: -1 });

// Méthode pour formater la date
avisSchema.methods.getFormattedDate = function() {
  return this.dateCreation.toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

// Middleware pre-save pour validation supplémentaire
avisSchema.pre('save', function(next) {
  if (this.commentaire && this.commentaire.length < 10) {
    throw new Error('Le commentaire doit contenir au moins 10 caractères');
  }
  next();
});

const Avis = mongoose.model('Avis', avisSchema);

module.exports = Avis;