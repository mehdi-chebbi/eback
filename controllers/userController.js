const User = require("../models/User");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

const mongoose = require("mongoose");

// Fonction d'inscription
exports.registerUser = async (req, res) => {
  try {
    const { nom, prenom, email, password, role, Langue, phone, organisation, poste, adresse, departement } = req.body;
    const photo = req.file ? req.file.filename : null; // Vérifie si une photo est uploadée

    // Vérification des champs obligatoires communs
    if (!nom || !prenom || !email || !password || !role || !Langue || !phone || !adresse) {
      return res.status(400).json({ message: "Tous les champs obligatoires doivent être remplis." });
    }

    // Vérification des conditions spécifiques au rôle
    if (role === "apprenant") {
      if (!departement) {
        return res.status(400).json({ message: "Le département est obligatoire pour le rôle apprenant." });
      }
    } else if (role === "partenaire") {
      if (!organisation) {
        return res.status(400).json({ message: "L'organisation est obligatoire pour le rôle partenaire." });
      }
    } else {
      return res.status(400).json({ message: "Le rôle doit être 'apprenant' ou 'partenaire'." });
    }

    // Attribution automatique de l'organisation si le rôle est apprenant
    const finalOrganisation = role === "apprenant" ? "OSS" : organisation || null;

    // Vérification si l'email existe déjà
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ message: "Cet email est déjà utilisé." });
    }

    // Création de l'utilisateur
    user = new User({ 
      nom, 
      prenom, 
      email, 
      password, 
      role, 
      Langue, 
      photo, 
      phone,
      isActive : false ,  
      organisation: finalOrganisation, // Organisation définie dynamiquement
      poste, 
      adresse, 
      departement: role === "apprenant" ? departement : null // Département uniquement si apprenant
    });

    await user.save();

    res.status(201).json({ message: "Utilisateur créé avec succès !" });
  } catch (error) {
    console.error("Erreur d'inscription :", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};




exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Veuillez entrer votre email et mot de passe." });
    }

    const user = await User.findOne({ email });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(400).json({ message: "Identifiants invalides !" });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: "Votre compte a été désactivé. Contactez l'administrateur." });
    }

    const token = jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.json({ message: "Connexion réussie !", token, user });
  } catch (error) {
    console.error(error); // Affichage d'erreur dans la console pour débogage
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};
exports.logoutUser = (req, res) => {
  res.json({ message: "Déconnexion réussie" });
};

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};


exports.getUserDetails = async (req, res) => {
  try {
    // Récupérer l'ID de l'utilisateur depuis les paramètres de l'URL
    const userId = req.params.userId;

    // Trouver l'utilisateur par son ID
    const user = await User.findById(userId);

    // Vérifier si l'utilisateur existe
    if (!user) {
      return res.status(404).json({ message: "Utilisateur non trouvé." });
    }

    res.status(200).json(user);  // Retourner l'utilisateur sous forme de réponse JSON
  } catch (error) {
    console.error("Erreur lors de la récupération des détails de l'utilisateur :", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};


exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { nom, prenom, email,  role, Langue,photo,departement,organisation,poste,phone, isActive } = req.body;

    let user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "Utilisateur non trouvé" });
    }

    const updateFields = { nom, prenom, email, role, Langue,organisation,poste,phone,photo,departement, isActive };


    const updatedUser = await User.findByIdAndUpdate(id, updateFields, { new: true }).select("-password");

    res.json({ message: "Utilisateur mis à jour avec succès", updatedUser });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({ message: "Utilisateur non trouvé" });
    }

    await User.findByIdAndDelete(id);
    res.json({ message: "Utilisateur supprimé avec succès" });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "Utilisateur non trouvé." });
    }

    const otp = crypto.randomInt(100000, 999999).toString();

    user.resetToken = otp;
    user.resetTokenExpire = Date.now() + 10 * 60 * 1000; 
    await user.save();

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: "Réinitialisation de votre mot de passe",
      text: `Votre code de vérification : ${otp}`
    });

    res.json({ message: "Un code de vérification a été envoyé à votre email." });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

exports.verifyResetCode = async (req, res) => {
  try {
    const { email, code } = req.body;
    const user = await User.findOne({ email });

    if (!user || user.resetToken !== code || user.resetTokenExpire < Date.now()) {
      return res.status(400).json({ message: "Code invalide ou expiré." });
    }

    res.json({ message: "Code vérifié avec succès. Vous pouvez réinitialiser votre mot de passe." });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};
exports.resetPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    // Vérifier si le nouveau mot de passe est fourni
    if (!newPassword) {
      return res.status(400).json({ message: "Veuillez fournir un nouveau mot de passe." });
    }

    // Trouver l'utilisateur par email
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "Utilisateur non trouvé" });
    }

    // Hachage du nouveau mot de passe
    const salt = await bcrypt.genSalt(10); // Générer un sel pour le hachage
    const hashedPassword = await bcrypt.hash(newPassword, salt); // Hacher le mot de passe

    // Préparer les champs à mettre à jour
    const updateFields = { password: hashedPassword };

    // Mettre à jour le mot de passe dans la base de données sans utiliser save()
    const updatedUser = await User.findByIdAndUpdate(user._id, updateFields, { new: true }).select("-password");

    res.json({ message: "Mot de passe réinitialisé avec succès !",updatedUser  });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};


exports.LanguePrefence = async (req, res) => {
  try {
    const { language } = req.body;
    const userId = req.user.id; // Récupérer l'ID de l'utilisateur (supposons que l'utilisateur est authentifié)

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }

    // Mettre à jour la langue préférée de l'utilisateur
    user.Langue = language;
    await user.save();

    res.json({ message: 'Langue mise à jour avec succès' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};
//récupere la langue 

exports.LangueGET= async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('language'); // Récupérer la langue préférée
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }

    res.json({ language: user.Langue });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};


exports.emailCheck= async (req, res) => {
  try {
    const { email } = req.query;
    const user = await User.findOne({ email });
    res.json(!!user); // Renvoie true si l'email existe, false sinon
  } catch (error) {
    console.error("Erreur lors de la vérification de l'email :", error);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

exports.toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;

    let user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "Utilisateur non trouvé" });
    }

    // Inversion de la valeur de isActive
    user.isActive = !user.isActive;
    await user.save();

    res.json({ message: `Statut de l'utilisateur mis à jour : ${user.isActive ? "Actif" : "Inactif"}`, user });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configuration de Multer pour stocker les images
const uploadDir = "./uploads/";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname)); // Nom unique pour chaque fichier
  }
});
const upload = multer({ storage });

exports.updateUserPhoto = async (req, res) => {
  try {
    const { id } = req.params;

    // Utilise Multer pour gérer l'upload du fichier
    upload.single('photo')(req, res, async (err) => {  // "photo" est le nom du champ dans le FormData
      if (err) {
        return res.status(500).json({ message: "Erreur lors de l'upload de la photo", error: err.message });
      }

      // Vérifie si un fichier a bien été téléchargé
      if (!req.file) {
        return res.status(400).json({ message: "Aucun fichier photo téléchargé" });
      }

      // Vérifie si l'utilisateur existe
      let user = await User.findById(id);
      if (!user) {
        return res.status(404).json({ message: "Utilisateur non trouvé" });
      }

      // Met à jour le champ 'photo' de l'utilisateur avec le nom du fichier téléchargé
      user.photo = req.file.filename;

      // Sauvegarde les modifications dans la base de données
      await user.save();

      // Retourne la réponse avec l'utilisateur mis à jour et la photo
      res.json({ message: "Photo de l'utilisateur mise à jour avec succès", updatedUser: user });
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

exports.updateAvancement = async (req, res) => {
  try {
    const { userId, leconId, moduleId } = req.params;
    const { progres, max = false } = req.body; // ✅ Ajout de max par défaut

    // Vérifier si l'utilisateur existe
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "Utilisateur non trouvé" });
    }

    // Vérifier si l'utilisateur a déjà un avancement pour ce module
    let moduleAvancement = user.avancement.find(m => m.moduleId.toString() === moduleId);

    if (!moduleAvancement) {
      moduleAvancement = { moduleId, lecons: [], max }; // ✅ Ajout de max ici
      user.avancement.push(moduleAvancement);
    }

    // Vérifier si la leçon est déjà suivie
    let leconAvancement = moduleAvancement.lecons.find(l => l.leconId.toString() === leconId);

    if (!leconAvancement) {
      moduleAvancement.lecons.push({ leconId, progres });
    } else {
      leconAvancement.progres = progres;
    }

    // ✅ Calcul de la somme des progrès
    const totalProgres = moduleAvancement.lecons.reduce((sum, l) => sum + l.progres, 0);
    
    // ✅ Mettre max à true si la somme des progrès atteint 100
    moduleAvancement.max = totalProgres >= 100;

    console.log("Avancement mis à jour:", moduleAvancement);

    await user.save();

    return res.status(200).json({ 
      success: true, 
      message: "Avancement mis à jour", 
      avancement: user.avancement 
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Erreur serveur", error });
  }
};


exports.findProgresByIdModuleIdLecon = async (req, res) => {
  try {
    const { userId, moduleId, leconId } = req.params;

    // Validation des paramètres
    if (!userId || !moduleId || !leconId) {
      return res.status(400).json({ success: false, message: "Paramètres manquants ou invalides" });
    }

    // Vérifier si l'utilisateur existe
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "Utilisateur non trouvé" });
    }

    // Trouver l'avancement du module pour cet utilisateur
    const moduleAvancement = user.avancement.find(m => m.moduleId.toString() === moduleId);

    if (!moduleAvancement) {
      return res.status(404).json({ success: false, message: "Module non trouvé pour cet utilisateur" });
    }

    // Trouver l'avancement de la leçon dans ce module
    const leconAvancement = moduleAvancement.lecons.find(l => l.leconId.toString() === leconId);

    if (!leconAvancement) {
      return res.status(404).json({ success: false, message: "Leçon non trouvée dans ce module" });
    }

    // Retourner l'avancement de la leçon
    return res.status(200).json({
      success: true,
      message: "Avancement de la leçon trouvé",
      progres: leconAvancement.progres
    });

  } catch (error) {
    console.error("Erreur lors de la recherche de l'avancement:", error);
    return res.status(500).json({ success: false, message: "Erreur serveur", error: error.message });
  }
};
exports.findProgresByIdUser = async (req, res) => {
  try {
    const userId = req.params.userId; // On récupère l'ID de l'utilisateur depuis les paramètres de la requête

    // Recherche de l'utilisateur par son ID et peupler les modules et leçons
    const user = await User.findById(userId).populate({
      path: "avancement.moduleId",
      select: "titre description id", // Sélectionner les champs pertinents du module
    }).populate({
      path: "avancement.lecons.leconId",
      select: "titre contenu id", // Sélectionner les champs pertinents de la leçon
    });

    if (!user) {
      return res.status(404).json({ message: "Utilisateur non trouvé" });
    }

    const avancement = user.avancement.map(module => {
      // Calcul du total des progrès pour ce module
      const totalProgresModule = module.lecons.reduce((sum, lecon) => sum + lecon.progres, 0);
      return {
        totalProgresModule: totalProgresModule, // Ajout du total des progrès
        moduleIdd : module.moduleId._id,
        maxx:module.max,
        lecons: module.lecons.map(lecon => ({
          leconId: lecon.leconId._id,
          progres: lecon.progres,
        }))
      };
    });

    // Réponse avec les données d'avancement
    return res.status(200).json({ avancement });
  } catch (error) {
    console.error("Erreur lors de la récupération des progrès :", error);
    return res.status(500).json({ message: "Erreur serveur. Impossible de récupérer l'avancement de l'utilisateur" });
  }

};


exports.updateQuizEvaluation = async (req, res) => {
  const { formationId, quizId, evaluation } = req.body;
  const { userId } = req.params; // userId dans les paramètres d'URL

  // Validation des IDs
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ message: "ID utilisateur invalide" });
  }
  if (!mongoose.Types.ObjectId.isValid(formationId)) {
    return res.status(400).json({ message: "ID formation invalide" });
  }
  if (!mongoose.Types.ObjectId.isValid(quizId)) {
    return res.status(400).json({ message: "ID quiz invalide" });
  }

  // Validation de l'évaluation
  if (typeof evaluation !== "number" || evaluation < 0 || evaluation > 100) {
    return res.status(400).json({
      message: "L'évaluation doit être un nombre entre 0 et 100",
    });
  }

  try {
    // Vérifier si l'utilisateur existe
    let user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "Utilisateur non trouvé" });
    }

    // Vérifier si la formation existe dans l'utilisateur
    let formationIndex = user.evaluation.findIndex(
      (f) => f.FormationId.toString() === formationId
    );

    if (formationIndex === -1) {
      // Ajouter la formation si elle n'existe pas
      user.evaluation.push({ FormationId: formationId, quizes: [] });
      formationIndex = user.evaluation.length - 1; // Mettre à jour l'index
    }

    // Vérifier si le quiz existe dans la formation
    let quizIndex = user.evaluation[formationIndex].quizes.findIndex(
      (q) => q.quizId.toString() === quizId
    );

    if (quizIndex === -1) {
      // Ajouter le quiz si nécessaire
      user.evaluation[formationIndex].quizes.push({ quizId, evaluations: [] });
      quizIndex = user.evaluation[formationIndex].quizes.length - 1;
    }

    // Mettre à jour l'évaluation
    user.evaluation[formationIndex].quizes[quizIndex].evaluations = evaluation;

    // Sauvegarde de l'utilisateur mis à jour
    await user.save();

    res.status(200).json({
      message: "Évaluation mise à jour avec succès",
      user,
    });
  } catch (error) {
    console.error("Erreur serveur:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};


exports.getQuizzes = async (req, res) => {
  const { userId, formationId } = req.params;

  // Validation des IDs
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ message: "ID utilisateur invalide" });
  }
  if (!mongoose.Types.ObjectId.isValid(formationId)) {
    return res.status(400).json({ message: "ID formation invalide" });
  }

  try {
    // Trouver l'utilisateur
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "Utilisateur non trouvé" });
    }

    // Trouver la formation dans les évaluations de l'utilisateur
    const formation = user.evaluation.find(
      (f) => f.FormationId.toString() === formationId
    );

    if (!formation) {
      return res
        .status(404)
        .json({ message: "Formation non trouvée pour cet utilisateur" });
    }

    res.status(200).json({ quizzes: formation.quizes, evaluations: formation.quizes.map(quiz => quiz.evaluations)  });
  } catch (error) {
    console.error("Erreur serveur:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }



};


exports.getUserFormationsWithProgress = async (req, res) => {
  try {
      const userId = req.params.userId;

      // Vérifier que l'ID est valide
      if (!mongoose.Types.ObjectId.isValid(userId)) {
          return res.status(400).json({ success: false, message: "ID utilisateur invalide" });
      }

      // Trouver l'utilisateur et peupler les données nécessaires
      const user = await User.findById(userId)
          .populate({
              path: 'evaluation.FormationId',
              select: 'nom formationId', // Sélectionner les champs nécessaires du module
              populate: {
                  path: 'formationId',
                  select: 'titre description' // Sélectionner les champs nécessaires de la formation
              }
          })
          .populate({
              path: 'avancement.lecons.leconId',
              select: 'titre duree' // Sélectionner les champs nécessaires de la leçon
          });

      if (!user) {
          return res.status(404).json({ success: false, message: "Utilisateur non trouvé" });
      }

      // Structurer les données de réponse
      const formations = user.avancement.map(avancement => {
          // Calculer la progression globale pour ce module
          const totalLecons = avancement.lecons.length;
          const totalProgres = avancement.lecons.reduce((sum, lecon) => sum + lecon.progres, 0);
          const progressionGlobale = totalLecons > 0 ? Math.round((totalProgres / totalLecons) * 100) : 0;

          return {
              formationId: avancement.moduleId.formationId._id,
              formationTitre: avancement.moduleId.formationId.titre,
              formationDescription: avancement.moduleId.formationId.description,
              moduleId: avancement.moduleId._id,
              moduleNom: avancement.moduleId.nom,
              termine: avancement.max,
              progressionGlobale,
              lecons: avancement.lecons.map(lecon => ({
                  leconId: lecon.leconId._id,
                  leconTitre: lecon.leconId.titre,
                  duree: lecon.leconId.duree,
                  progres: lecon.progres
              }))
          };
      });

      // Grouper par formation (si un utilisateur peut avoir plusieurs modules dans une formation)
      const formationsGrouped = formations.reduce((acc, curr) => {
          const existingFormation = acc.find(f => f.formationId.equals(curr.formationId));
          if (existingFormation) {
              existingFormation.modules.push({
                  moduleId: curr.moduleId,
                  moduleNom: curr.moduleNom,
                  termine: curr.termine,
                  progressionGlobale: curr.progressionGlobale,
                  lecons: curr.lecons
              });
              // Recalculer la progression globale de la formation
              existingFormation.progressionGlobale = Math.round(
                  existingFormation.modules.reduce((sum, m) => sum + m.progressionGlobale, 0) / 
                  existingFormation.modules.length
              );
          } else {
              acc.push({
                  formationId: curr.formationId,
                  formationTitre: curr.formationTitre,
                  formationDescription: curr.formationDescription,
                  progressionGlobale: curr.progressionGlobale,
                  modules: [{
                      moduleId: curr.moduleId,
                      moduleNom: curr.moduleNom,
                      termine: curr.termine,
                      progressionGlobale: curr.progressionGlobale,
                      lecons: curr.lecons
                  }]
              });
          }
          return acc;
      }, []);

      // Calculer les statistiques globales
      const stats = {
        totalFormations: formationsGrouped.length,
        formationsTerminees: formationsGrouped.filter(f => f.progressionGlobale === 100).length,
        progressionMoyenne: formationsGrouped.length > 0 
            ? Math.round(
                formationsGrouped.reduce((sum, f) => sum + f.progressionGlobale, 0) / formationsGrouped.length
            )
            : 0
    };
    

      res.status(200).json({ 
          success: true, 
          data: {
              formations: formationsGrouped,
              stats
          }
      });

  } catch (error) {
      console.error("Erreur lors de la récupération des formations:", error);
      res.status(500).json({ 
          success: false, 
          message: "Erreur serveur lors de la récupération des formations",
          error: error.message 
      });
  }





  
};



exports.getUserEvaluationsWithDetails = async (req, res) => {
  try {
    const userId = req.params.userId;

    // Récupérer l'utilisateur avec les données peuplées
    const user = await User.findById(userId)
      .populate({
        path: 'evaluation.FormationId',
        select: 'titre description photo'
      })
      .populate({
        path: 'evaluation.quizes.quizId',
        select: 'titre questions durée'
      });

    if (!user) {
      return res.status(404).json({ message: "Utilisateur non trouvé" });
    }

    // Préparer la réponse
    const evaluations = user.evaluation.map(evalItem => {
      if (!evalItem.FormationId) {
        console.warn('FormationId non peuplé pour:', evalItem);
        return null;
      }

      const quizes = (evalItem.quizes || [])
        .filter(quizItem => quizItem.quizId) // Vérifier que quizId est peuplé
        .map(quizItem => ({
          _id: quizItem.quizId._id,
          titre: quizItem.quizId.titre,
          questions: quizItem.quizId.questions,
          durée: quizItem.quizId.durée,
          noteObtenue: quizItem.evaluations,
          _idQuizItem: quizItem._id
        }));

      return {
        formation: {
          _id: evalItem.FormationId._id,
          titre: evalItem.FormationId.titre,
          description: evalItem.FormationId.description,
          photo : evalItem.FormationId.photo
        },
        quizes: quizes,
        _idEvaluation: evalItem._id
      };
    }).filter(item => item !== null); // Retirer les évaluations invalides

    res.status(200).json(evaluations);
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ 
      message: "Erreur serveur",
      error: error.message 
    });
  }
};
