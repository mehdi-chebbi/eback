const User = require("../models/User");
const Formation = require("../models/Formation");
const Participation = require("../models/Participation"); // Importez le modèle Participation


const inscrireUtilisateurFormation = async (req, res) => {
    try {
        const { utilisateurId, formationId } = req.params;
        
        // Récupérer les objets utilisateur et formation
        const utilisateur = await User.findById(utilisateurId);
        const formation = await Formation.findById(formationId);

        if (!utilisateur || !formation) {
            return res.status(404).json({ message: "Utilisateur ou Formation non trouvé(e)" });
        }

        // Vérifier si l'utilisateur est déjà inscrit à la formation
        const participationExistante = await Participation.findOne({
            utilisateur: utilisateurId,
            formation: formationId
        });

        if (participationExistante) {
            return res.status(400).json({ message: "L'utilisateur est déjà inscrit à cette formation" });
        }

        // Créer la nouvelle participation
        const nouvelleParticipation = new Participation({
            utilisateur: utilisateurId,
            formation: formationId
        });
        await nouvelleParticipation.save();

        // Ajouter la formationId dans le tableau evaluation de l'utilisateur
        await User.findByIdAndUpdate(
            utilisateurId,
            {
                $push: {
                    evaluation: {
                        FormationId: formationId,
                        quizes: [] // Initialiser avec un tableau vide de quizes
                    }
                }
            },
            { new: true }
        );

        res.status(201).json({
            message: "Utilisateur inscrit à la formation avec succès",
            participation: nouvelleParticipation
        });
    } catch (error) {
        console.error("Erreur lors de l'inscription :", error);
        res.status(500).json({ error: error.message });
    }
};

const getFormationsForUtilisateur = async (req, res) => {
    try {
        const { utilisateurId } = req.params; // Récupérer l'ID de l'utilisateur depuis les paramètres
        
        // Trouver les participations de l'utilisateur
        const participations = await Participation.find({ utilisateur: utilisateurId }).populate('formation');
        
        if (participations.length === 0) {
            return res.status(404).json({ message: "Aucune formation trouvée pour cet utilisateur" });
        }
        
        const formations = participations.map(participation => participation.formation);
        
        res.status(200).json({
            message: "Formations de l'utilisateur récupérées avec succès",
            formations
        });
    } catch (error) {
        console.error("Erreur lors de la récupération des formations :", error);
        res.status(500).json({ error: error.message });
    }
};
const updateStatutParticipation = async (req, res) => {
    try {
        const { participationId } = req.params; // ID de la participation à mettre à jour
        const { statut } = req.body; // Nouveau statut

        // Vérifier si le statut est valide
        if (!['en cours', 'terminé', 'abandonné'].includes(statut)) {
            return res.status(400).json({ message: "Statut invalide" });
        }

        // Mettre à jour le statut de la participation
        const participation = await Participation.findByIdAndUpdate(
            participationId,
            { statut },
            { new: true }
        );

        if (!participation) {
            return res.status(404).json({ message: "Participation non trouvée" });
        }

        res.status(200).json({
            message: "Statut de la participation mis à jour avec succès",
            participation
        });
    } catch (error) {
        console.error("Erreur lors de la mise à jour du statut :", error);
        res.status(500).json({ error: error.message });
    }
};
// Vérifier si un utilisateur est inscrit à une formation
const checkParticipation = async (req, res) => {
    try {
      const { userId, formationId } = req.params;
  
      // Recherche la participation en utilisant le nom de champ correct : "utilisateur"
      const participation = await Participation.findOne({
        utilisateur: userId,
        formation: formationId
      });
  
      return res.json({ isInscrit: participation ? true : false });
    } catch (error) {
      res.status(500).json({ message: "Erreur serveur", error });
    }
  };
  const deleteParticipation = async (req, res) => {
    try {
      const { utilisateurId, formationId } = req.params;
  
      // Recherche et suppression de la participation en une seule opération
      const participation = await Participation.findOneAndDelete({
        utilisateur: utilisateurId,
        formation: formationId
      });
  
      if (!participation) {
        return res.status(404).json({ message: "Participation non trouvée" });
      }
  
      return res.status(200).json({ message: "Participation supprimée avec succès" });
    } catch (error) {
      console.error("Erreur lors de la suppression de la participation :", error);
      return res.status(500).json({ error: error.message });
    }
  };
  

  


module.exports = { inscrireUtilisateurFormation , getFormationsForUtilisateur , updateStatutParticipation,checkParticipation,deleteParticipation };