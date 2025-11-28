// controllers/avisController.js
const Avis = require('../models/Avis');
const User = require("../models/User");

exports.getAvisByIDUser = async (req, res) => {
  try {
      const userId = req.params.id; // Récupération de l'ID depuis les paramètres de la route

      // Vérification que l'ID est fourni
      if (!userId) {
          return res.status(400).json({
              success: false,
              message: "L'ID utilisateur est requis."
          });
      }

      // Recherche des avis dans la base de données
      const avis = await Avis.find({ utilisateur: userId })
                            .sort({ createdAt: -1 }); // Tri par date décroissante

      // Vérification si des avis existent
      if (!avis || avis.length === 0) {
          return res.status(404).json({
              success: false,
              message: "Aucun avis trouvé pour cet utilisateur."
          });
      }

      // Réponse avec les avis trouvés
      res.status(200).json({
          success: true,
          count: avis.length,
          data: avis
      });

  } catch (err) {
      console.error('Erreur lors de la récupération des avis :', err);
      res.status(500).json({
          success: false,
          message: "Une erreur est survenue lors de la récupération des avis.",
          error: err.message
      });
  }
};

exports.creerAvis = async (req, res) => {
  try {
    const { evaluation, commentaire, utilisateur } = req.body;

    if (!utilisateur || !evaluation || !commentaire) {
      return res.status(400).json({
        success: false,
        message: "Les champs 'utilisateur', 'evaluation' et 'commentaire' sont requis."
      });
    }

    // Vérifie que l'utilisateur existe et récupère ses données (nom, prénom, image, etc.)
    const userData = await User.findById(utilisateur).select("nom prenom photo");

    if (!userData) {
      return res.status(404).json({
        success: false,
        message: "Utilisateur non trouvé."
      });
    }

    const nouvelAvis = new Avis({
      utilisateur,
      evaluation,
      commentaire,
      metadonnees: {
        ip: req.ip || req.connection.remoteAddress,
        navigateur: req.headers['user-agent'] || 'Navigateur inconnu'
      }
    });

    await nouvelAvis.save();

    // 🔔 Envoie les vraies infos de l’utilisateur
    const io = req.app.get('io');
    io.emit('receiveNotification', {
      message: `Nouvel avis ajouté par ${userData.nom} ${userData.prenom}`,
      userName : userData.nom ,
      userFirstName :userData.prenom,
      image: userData.photo,
      idUser : userData._id,
      date: new Date()
    });

    res.status(201).json({
      success: true,
      data: nouvelAvis,
      utilisateurDetails: userData
    });
  } catch (err) {
    console.error("Erreur lors de la création de l'avis :", err);
    res.status(500).json({
      success: false,
      message: "Une erreur est survenue lors de la création de l'avis.",
      error: err.message
    });
  }
};




  exports.deleteAvis = async (req, res) => {
    try {
      const avisId = req.params.id;
  
      if (!avisId) {
        return res.status(400).json({
          success: false,
          message: "L'identifiant de l'avis est requis."
        });
      }
  
      const deletedAvis = await Avis.findByIdAndDelete(avisId);
  
      if (!deletedAvis) {
        return res.status(404).json({
          success: false,
          message: "Aucun avis trouvé avec cet identifiant."
        });
      }
  
      res.status(200).json({
        success: true,
        message: "Avis supprimé avec succès.",
        data: deletedAvis
      });
    } catch (err) {
      console.error('Erreur lors de la suppression de l\'avis :', err);
      res.status(500).json({
        success: false,
        message: "Une erreur est survenue lors de la suppression de l'avis.",
        error: err.message
      });
    }
  };
  exports.updateAvis = async (req, res) => {
    try {
      const avisId = req.params.id;
      const { evaluation, commentaire, utilisateur, statut } = req.body;
  
      if (!avisId) {
        return res.status(400).json({
          success: false,
          message: "L'identifiant de l'avis est requis."
        });
      }
  
  
      // Mettre à jour l'avis
      const updatedAvis = await Avis.findByIdAndUpdate(
        avisId,
        {
          utilisateur,
          evaluation,
          commentaire,
          statut,  // Mise à jour du statut
          metadonnees: {
            ip: req.ip || req.connection.remoteAddress,
            navigateur: req.headers['user-agent'] || 'Navigateur inconnu'
          }
        },
        { new: true, runValidators: true } // Retourne le document mis à jour et exécute les validations
      );
  
      if (!updatedAvis) {
        return res.status(404).json({
          success: false,
          message: "Aucun avis trouvé avec cet identifiant."
        });
      }
  
      res.status(200).json({
        success: true,
        message: "Avis mis à jour avec succès.",
        data: updatedAvis
      });
    } catch (err) {
      console.error('Erreur lors de la mise à jour de l\'avis :', err);
      res.status(500).json({
        success: false,
        message: "Une erreur est survenue lors de la mise à jour de l'avis.",
        error: err.message
      });
    }
  };
    
  
  exports.listerAvis = async (req, res) => {
    try {
      const avis = await Avis.find()
        .sort({ dateCreation: -1 })
        .populate({
          path: 'utilisateur',
          select: 'nom prenom photo role',
          options: { lean: true } // améliore la performance en renvoyant des objets JS simples
        });
  
      res.status(200).json({
        success: true,
        count: avis.length,
        data: avis
      });
    } catch (err) {
      console.error('Erreur lors de la récupération des avis :', err);
      res.status(500).json({
        success: false,
        message: 'Erreur serveur lors de la récupération des avis.'
      });
    }
  };
// Autres méthodes: getAvis, mettreAJourAvis, supprimerAvis, etc.