const Lecon = require("../models/Lecon");
const Module = require("../models/Module");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const fs = require("fs");

// Configuration de multer pour stocker les fichiers localement
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/"); // Dossier où stocker les fichiers
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname); // Nom du fichier avec horodatage
  }
});

const upload = multer({ storage }).single("file"); // Pour un seul fichier


// Fonction pour ajouter une leçon
const AddLecon = async (req, res) => {
  // Appliquer multer pour traiter le fichier
  upload(req, res, async (err) => {
    if (err) {
      return res.status(500).json({ error: "Erreur lors de l'upload du fichier" });
    }

    try {
      const { ModuleId } = req.params;
      const { titre, type,description,progres} = req.body;
      

      // Vérifier si le module existe
      const module = await Module.findById(ModuleId);
      if (!module) {
        return res.status(404).json({ message: "Module non trouvé" });
      }

      // Vérification du fichier en fonction du type
      let contenu = null;
     

      // Si le type est différent de "text", on attend un fichier
      if (type !== "text" && req.file) {
        contenu = `http://localhost:3000/uploads/${req.file.filename}`; 
        
       // L'URL du fichier téléchargé
      } 
    
      else if (type !== "text" && !req.file) {
        // Si un fichier est requis pour ce type et qu'il est absent
        return res.status(400).json({ error: "Un fichier est requis pour ce type de leçon" });
      }

     
      // Si le type est "text", le contenu sera directement le texte envoyé
      if (type === "text") {
        contenu = req.body.contenu; // Le texte envoyé dans le champ "contenu"
      }

      // Créer et enregistrer la nouvelle leçon
      const newLecon = new Lecon({
        titre,
        contenu, // Stocke l'URL du fichier ou le texte
        type,
        progres,
        description 
      
      });

      await newLecon.save();

      // Ajouter la leçon au module
      module.lecons.push(newLecon._id);
      await module.save();

      res.status(201).json({
        message: "Leçon ajoutée au module avec succès",
        lecon: newLecon,
        module
      });

    } catch (error) {
      console.error("Erreur lors de l'ajout de la leçon :", error);
      res.status(500).json({ error: error.message });
    }
  });
};
const deleteLecon = async (req, res) => {
  try {
    const { moduleId, leconId } = req.params;

    // Vérifier si le module existe
    const module = await Module.findById(moduleId);
    if (!module) {
      return res.status(404).json({ message: "Module non trouvé" });
    }

    // Vérifier si la leçon existe
    const lecon = await Lecon.findById(leconId);
    if (!lecon) {
      return res.status(404).json({ message: "Leçon non trouvée" });
    }

    // Supprimer la leçon de la base de données
    await Lecon.findByIdAndDelete(leconId);

    // Retirer la leçon de la liste des leçons du module
    module.lecons = module.lecons.filter(id => id.toString() !== leconId);
    await module.save();

    res.status(200).json({ message: "Leçon supprimée avec succès" });
  } catch (error) {
    console.error("Erreur lors de la suppression de la leçon :", error);
    res.status(500).json({ error: error.message });
  }
};
const updateLecon = async (req, res) => {
  upload(req, res, async (err) => {
    if (err) {
      return res.status(500).json({ error: "Erreur lors de l'upload du fichier" });
    }

    try {
      const { leconId } = req.params;
      const { titre, type, contenu,description, progres } = req.body;

      // Vérifier si la leçon existe
      const lecon = await Lecon.findById(leconId);
      if (!lecon) {
        return res.status(404).json({ message: "Leçon non trouvée" });
      }

      // Vérification et mise à jour du contenu
      if (type === "text") {
        lecon.contenu = contenu; // Met à jour le texte directement
      } else if (req.file) {
        lecon.contenu = `/uploads/${req.file.filename}`; // Met à jour l'URL du fichier
      }

      // Mise à jour des autres champs
      lecon.titre = titre || lecon.titre;
      lecon.type = type || lecon.type;
      lecon.progres= progres || lecon.progres
      lecon.description = description || lecon.description;

      await lecon.save();

      res.status(200).json({
        message: "Leçon mise à jour avec succès",
        lecon
      });

    } catch (error) {
      console.error("Erreur lors de la mise à jour de la leçon :", error);
      res.status(500).json({ error: error.message });
    }
  });
};

const getLeconByIdModule = async (req, res) => {
  try {
    const { ModuleId } = req.params;

    // Vérifier si le module existe
    const module = await Module.findById(ModuleId).populate("lecons"); 
    if (!module) {
      return res.status(404).json({ message: "Module non trouvé" });
    }

    // Renvoyer les leçons du module
    res.status(200).json({
      message: "Leçons récupérées avec succès",
      lecons: module.lecons
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des leçons :", error);
    res.status(500).json({ error: error.message });
  }
};

const getLeconById = async (req, res) => {
  try {
    const { moduleId, leconId } = req.params;

    // Vérifier si le module existe
    const module = await Module.findById(moduleId);
    if (!module) {
      return res.status(404).json({ message: "Module non trouvé" });
    }

    // Vérifier si la leçon existe
    const lecon = await Lecon.findById(leconId);
    if (!lecon) {
      return res.status(404).json({ message: "Leçon non trouvée" });
    }

    res.status(200).json(lecon);
  } catch (error) {
    console.error("Erreur lors de la récupération de la leçon :", error);
    res.status(500).json({ error: error.message });
  }
};


module.exports = { AddLecon,deleteLecon,updateLecon,getLeconByIdModule,getLeconById };
