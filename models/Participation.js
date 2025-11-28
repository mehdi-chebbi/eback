const mongoose = require("mongoose");

const ParticipationSchema = new mongoose.Schema({
    utilisateur: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    formation: { type: mongoose.Schema.Types.ObjectId, ref: 'Formation' },
    dateInscription: { type: Date, default: Date.now },
    statut: {
        type: String,
        enum: ['en cours', 'terminé', 'abandonné'],
        default: 'en cours'
    }
});

const Participation = mongoose.model('Participation', ParticipationSchema);
module.exports = Participation;
