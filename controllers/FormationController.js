const Formation = require("../models/Formation");
const Quiz = require("../models/Quiz");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Vérifier si les dossiers "uploads" et "ressources" existent, sinon les créer
const uploadDir = path.join(__dirname, "../uploads/");
const uploadDirVido = path.join(__dirname, "../uploads/videos");
const ressourceDir = path.join(__dirname, "../uploads/ressources/");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

if (!fs.existsSync(ressourceDir)) {
  fs.mkdirSync(ressourceDir);
}

// Filtre de fichiers autorisés
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = {
    photo: ["image/png", "image/jpeg", "image/jpg"],
    ressource: ["application/pdf", "text/plain"],
    videoIntroduction: ["video/mp4", "application/mp4"] // Correction: 'video/mp4' est plus standard
  };

  // Vérifie si le champ est reconnu et si le type MIME est autorisé pour ce champ
  if (allowedMimeTypes[file.fieldname] && allowedMimeTypes[file.fieldname].includes(file.mimetype)) {
    cb(null, true);
  } else {
    // Message d'erreur plus précis
    let errorMessage;
    switch(file.fieldname) {
      case 'photo':
        errorMessage = "Seules les images PNG, JPG, JPEG sont autorisées pour la photo";
        break;
      case 'ressource':
        errorMessage = "Seuls les fichiers PDF et TXT sont autorisés pour les ressources";
        break;
      case 'videoIntroduction':
        errorMessage = "Seuls les fichiers MP4 sont autorisés pour la vidéo d'introduction";
        break;
      default:
        errorMessage = `Type de fichier non autorisé pour le champ ${file.fieldname}`;
    }
    cb(new Error(errorMessage));
  }
};

// Configuration de Multer pour la gestion des fichiers
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath = uploadDir ; // Par défaut
    
    if (file.fieldname === "photo") {
      uploadPath = uploadDir ;
    } else if (file.fieldname === "ressource") {
      uploadPath =  ressourceDir;
    } else if (file.fieldname === "videoIntroduction") {
      uploadPath = uploadDirVido;
    }

    // Crée le répertoire s'il n'existe pas (nécessite fs-extra ou mkdirp en production)
    require('fs').mkdirSync(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    // Génère un nom de fichier unique avec l'extension originale
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

// Création de l'upload avec plusieurs fichiers
const upload = multer({ 
  storage, 
  fileFilter 
}).fields([
  { name: "photo", maxCount: 1 },  // Une seule photo autorisée
  { name: "ressource", maxCount: 5 } ,// Jusqu'à 5 fichiers ressource autorisés
  { name: "videoIntroduction", maxCount: 1 },
]);

// Controller pour ajouter une formation avec l'image et les ressources
const AddFormation = async (req, res) => {
  try {
    const { titre, description, thematique, departement, responsable, duree } = req.body;

    // Vérifier si les fichiers existent
    const photo = req.files["photo"] ? `http://localhost:3000/uploads/${req.files["photo"][0].filename}` : null;

    const ressources = req.files["ressource"] 
      ? req.files["ressource"].map(file => `http://localhost:3000/uploads/ressources/${file.filename}`) 
      : [];

      const videoIntroduction = req.files["videoIntroduction"] 
      ? `http://localhost:3000/uploads/videos/${req.files["videoIntroduction"][0].filename}` 
      : null;
    

    // Création de la formation
    const formation = new Formation({
      titre,
      description,
      thematique,
      photo,
      videoIntroduction,
      departement,
      duree,
      ressource: ressources,  // Attention à bien stocker en tableau
      modules: [],
      responsable
    });

    // Sauvegarde en base de données
    await formation.save();

    res.status(201).json({
      message: "Formation ajoutée avec succès",
      formationId: formation._id,
      photo: formation.photo,
      ressources: formation.ressource
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};



const getFormations = async (req, res) => {
  try {
    // Récupérer toutes les formations avec leurs modules (avec titres) et leurs leçons
    const formations = await Formation.find()
      .populate("responsable", "nom")  // Peupler le responsable
      .populate({
        path: "modules",  // Peupler les modules
        select: "titre",  // Sélectionner le champ titre des modules
        populate: {
          path: "lecons",  // Peupler les leçons dans chaque module
          select: "titre contenu type"  // Sélectionner les champs pertinents des leçons
        }
      });

    console.log("Données renvoyées par MongoDB:", formations);
    res.status(200).json(formations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const deleteFormation = async (req, res) => {
  const { id } = req.params;  // On récupère l'ID de la formation à partir des paramètres de la requête

  try {
    // Rechercher et supprimer la formation avec l'ID spécifié
    const formation = await Formation.findByIdAndDelete(id);

    if (!formation) {
      return res.status(404).json({ message: "Formation non trouvée" });
    }

    // Renvoi d'une réponse indiquant que la formation a été supprimée
    res.status(200).json({ message: "Formation supprimée avec succès" });
  } catch (error) {
    console.error("Erreur lors de la suppression de la formation:", error);
    res.status(500).json({ error: error.message });
  }
};


const getFormationById = async (req, res) => {
  try {
    const { id } = req.params; // Récupérer l'ID depuis l'URL

    // Récupérer la formation par ID, en peuplant le responsable, les modules et les leçons
    const formation = await Formation.findById(id)
      .populate("responsable", "nom") // Populer le responsable avec son nom
      .populate({
        path: "modules", // Populer les modules
        populate: {
          path: "lecons", // Populer les leçons des modules
          select: "titre type"
       // Récupérer uniquement le titre des leçons
        }
      });

    if (!formation) {
      return res.status(404).json({ message: "Formation non trouvée" });
    }

    console.log("Formation renvoyée par MongoDB:", formation);
    res.status(200).json(formation); // Renvoie la formation avec modules et leçons peuplés
  } catch (error) {
    console.error("Erreur lors de la récupération de la formation :", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

const getFormationsWithModules = async (req, res) => {
  try {
    const { ids } = req.body; // Tableau d'IDs de formations

    // Récupérer les formations avec leurs modules et leçons
    const formations = await Formation.find({
      _id: { $in: ids }
    })
    .populate("responsable", "nom")
    
    .populate({
      path: "modules",
      populate: {
        path: "lecons",
        select: "titre type"
      }
    });

    if (!formations || formations.length === 0) {
      return res.status(404).json({ message: "Aucune formation trouvée" });
    }

    res.status(200).json(formations);
  } catch (error) {
    console.error("Erreur lors de la récupération des formations :", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Controller pour mettre à jour une formation
const UpdateFormation = async (req, res) => {
  try {
    const { id } = req.params;
    const { titre, description, thematique, departement, responsable, duree } = req.body;

    // Rechercher la formation existante
    const formation = await Formation.findById(id);
    if (!formation) {
      return res.status(404).json({ message: "Formation non trouvée" });
    }

    // Mise à jour de la photo
    if (req.files["photo"]) {
      const oldPhotoPath = path.join(__dirname, "../uploads", path.basename(formation.photo));
      if (fs.existsSync(oldPhotoPath)) {
        fs.unlinkSync(oldPhotoPath);
      }
      formation.photo = `http://localhost:3000/uploads/${req.files["photo"][0].filename}`;
    }

    if (req.files["videoIntroduction"]) {
      const oldPhotoPath = path.join(__dirname, "../uploads/videos", path.basename(formation.videoIntroduction));
      if (fs.existsSync(oldPhotoPath)) {
        fs.unlinkSync(oldPhotoPath);
      }
      formation.videoIntroduction = `http://localhost:3000/uploads/videos/${req.files["videoIntroduction"][0].filename}`;
    }

    // Mise à jour des ressources (PDF, TXT)
    if (req.files["ressource"]) {
      // Supprimer les anciennes ressources si nécessaire
      formation.ressource.forEach((fileUrl) => {
        const oldFilePath = path.join(__dirname, "../uploads/ressources", path.basename(fileUrl));
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      });

      // Ajouter les nouvelles ressources
      formation.ressource = req.files["ressource"].map(file => `http://localhost:3000/uploads/ressources/${file.filename}`);
    }

    // Mise à jour des autres champs
    formation.titre = titre || formation.titre;
    formation.description = description || formation.description;
    formation.thematique = thematique || formation.thematique;
    formation.departement = departement || formation.departement;
    formation.responsable = responsable || formation.responsable;
    formation.duree = duree || formation.duree;

    // Sauvegarde
    await formation.save();

    res.status(200).json({
      message: "Formation mise à jour avec succès",
      formationId: formation._id,
      photo: formation.photo,
      ressources: formation.ressource
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};





// Ajouter un quiz à une formation
const ajouterUnQuiz = async (req, res) => {
  try {
    const { formationId } = req.params; // Récupérer l'ID de la formation depuis l'URL
    const { titre, questions } = req.body; // Récupérer les données du quiz depuis le body

    // Vérifier si la formation existe
    const formation = await Formation.findById(formationId);
    if (!formation) {
      return res.status(404).json({ message: "Formation non trouvée" });
    }

    // Créer un nouveau quiz
    const nouveauQuiz = new Quiz({
      titre,
      questions, // Les questions doivent être envoyées dans le body
    });

    // Sauvegarder le quiz dans la base de données
    const quizAjoute = await nouveauQuiz.save();

    // Ajouter l'ID du quiz à la formation
    formation.quiz.push(quizAjoute._id);
    await formation.save();

    res.status(201).json({ message: "Quiz ajouté avec succès", formation });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};


// Fonction pour récupérer un quiz par ID de formation
const getQuizzesByFormationId = async (req, res) => {
  try {
    const { idformation } = req.params;

    // Recherche de tous les quiz liés à la formation et récupération complète des données
    const formation = await Formation.findById(idformation).populate("quiz"); 

    if (!formation || !formation.quiz || formation.quiz.length === 0) {
      return res.status(404).json({ message: "Aucun quiz trouvé pour cette formation." });
    }

    console.log("Quizzes retournés par l'API:", formation.quiz); // 🔍 Vérification

    res.status(200).json(formation.quiz); // 🔹 Envoie directement le tableau de quiz
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

const updateQuizByIdFormation = async (req, res) => {
  try {
    const { idformation, idquiz } = req.params;
    const updateData = req.body;

    // Vérifier si la formation existe
    const formation = await Formation.findById(idformation);
    if (!formation) {
      return res.status(404).json({ message: "Formation non trouvée." });
    }

    // Vérifier si le quiz fait partie de cette formation
    if (!formation.quiz.includes(idquiz)) {
      return res.status(404).json({ message: "Quiz non trouvé dans cette formation." });
    }

    // Mettre à jour le quiz
    const updatedQuiz = await Quiz.findByIdAndUpdate(idquiz, updateData, { new: true });

    if (!updatedQuiz) {
      return res.status(404).json({ message: "Échec de la mise à jour du quiz." });
    }

    res.status(200).json({ message: "Quiz mis à jour avec succès.", updatedQuiz });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};


const getModulesByIDFormation = async (req, res) => {
  try {
    const { id } = req.params; // Récupérer l'ID de la formation depuis les paramètres

    // Trouver la formation avec ses modules associés
    const formation = await Formation.findById(id).populate("modules");

    if (!formation) {
      return res.status(404).json({ message: "Formation non trouvée" });
    }

    res.status(200).json({ modules: formation.modules });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};



const getQuizByIdFormation = async (req, res) => {
  try {
    const { id } = req.params; // L'ID de la formation
    
    // Vérifier si l'ID est valide
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "ID de formation invalide" });
    }

    // Trouver la formation et peupler les quiz
    const formation = await Formation.findById(id)
      .populate('quiz')
      .exec();

    if (!formation) {
      return res.status(404).json({ message: "Formation non trouvée" });
    }

    // Retourner les quiz de la formation
    res.status(200).json(formation.quiz);
  } catch (error) {
    console.error("Erreur lors de la récupération des quiz:", error);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

module.exports = { AddFormation,getFormations ,getModulesByIDFormation,getQuizByIdFormation,getFormationsWithModules, getFormationById , upload ,updateQuizByIdFormation, deleteFormation , UpdateFormation,ajouterUnQuiz,getQuizzesByFormationId };
