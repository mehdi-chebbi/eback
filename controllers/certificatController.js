const Certificat = require('../models/Certif');
const Tesseract = require('tesseract.js');
const sharp = require('sharp');
// Ajouter un certificat
const fs= require('fs');
const multer = require("multer");
const path = require("path");
// ajuste selon ton chemin réel

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, './uploads/imagesCertif');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ dest: 'uploads/imagesCertif/' }).fields([
  { name: 'image', maxCount: 1 },
  { name: 'BackgroundImage', maxCount: 1 }
]);


// Création ou mise à jour de certificat
// Création ou mise à jour de certificat
exports.createCertificat = async (req, res) => {
  try {
    const { idUser, idFormation } = req.params;

    if (!idUser || !idFormation) {
      return res.status(400).json({ message: 'idUser et idFormation sont requis.' });
    }

    // Traitement du fichier
    upload(req, res, async (err) => {
      if (err) {
        return res.status(400).json({ message: 'Erreur upload', error: err.message });
      }
    
      const imageFile = req.files?.image?.[0];
      const backgroundFile = req.files?.BackgroundImage?.[0];
    
      const imageUrl = imageFile ? `http://localhost:3000/uploads/imagesCertif/${imageFile.filename}` : null;
      const backgroundImageUrl = backgroundFile ? `http://localhost:3000/uploads/imagesCertif/${backgroundFile.filename}` : null;

      // Parser les maps envoyées depuis le frontend (en JSON dans req.body)
      let references = new Map();
      let logos = new Map();

      // Parser les références
      if (req.body.references) {
        try {
          const parsed = typeof req.body.references === 'string' 
            ? JSON.parse(req.body.references) 
            : req.body.references;
          references = new Map(Object.entries(parsed));
        } catch (e) {
          return res.status(400).json({ message: "Format invalide pour les références." });
        }
      }

      // Parser les logos
      if (req.body.logos) {
        try {
          const parsed = typeof req.body.logos === 'string' 
            ? JSON.parse(req.body.logos) 
            : req.body.logos;
          logos = new Map(Object.entries(parsed));
        } catch (e) {
          return res.status(400).json({ message: "Format invalide pour les logos." });
        }
      }

      console.log("References après parsing:", references);
      console.log("Logos après parsing:", logos);

      // Vérifier s'il existe déjà un certificat
      const existingCertificat = await Certificat.findOne({ idApprenant: idUser, idFormation });

      if (existingCertificat) {
        existingCertificat.ModelImage = imageUrl || existingCertificat.ModelImage;
        existingCertificat.BackgroundImage=backgroundImageUrl || existingCertificat.BackgroundImage;
        existingCertificat.references = Object.fromEntries(references);
        existingCertificat.logos = Object.fromEntries(logos);
        existingCertificat.titre = req.body.titre || existingCertificat.titre;
        existingCertificat.directeur = req.body.directeur || existingCertificat.directeur;

        const updated = await existingCertificat.save();
        return res.status(200).json(updated);
      } else {
        const newCertificat = new Certificat({
          idApprenant: idUser,
          idFormation,
          BackgroundImage: backgroundImageUrl,
          titre: req.body.titre || "Titre par défaut",
          directeur: req.body.directeur || "",
          ModelImage: imageUrl,
          references: Object.fromEntries(references),
          logos: Object.fromEntries(logos),
        });
        

        const saved = await newCertificat.save();
        return res.status(201).json(saved);
      }
    });

  } catch (error) {
    res.status(500).json({ message: "Erreur interne", error: error.message });
  }
};






// Obtenir tous les certificats
exports.getAllCertificats = async (req, res) => {
  try {
    const certificats = await Certificat.find()
      .populate('idUser')
      .populate('idFormation')
      .populate('image');
    res.status(200).json(certificats);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la récupération des certificats', error: error.message });
  }
};

// Obtenir les certificats par idFormation

// Obtenir un certificat par ID
exports.getCertificatById = async (req, res) => {
  try {
    const certificat = await Certificat.findById(req.params.id)
      .populate('idUser')
      .populate('idFormation');
    if (!certificat) return res.status(404).json({ message: 'Certificat introuvable' });
    res.status(200).json(certificat);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la récupération du certificat', error: error.message });
  }
};

// Supprimer un certificat
exports.deleteCertificat = async (req, res) => {
  try {
    const deleted = await Certificat.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Certificat non trouvé' });
    res.status(200).json({ message: 'Certificat supprimé avec succès' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la suppression', error: error.message });
  }
};

// Modifier un certificat
exports.updateCertificat = async (req, res) => {
  try {
    const updated = await Certificat.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: 'Certificat non trouvé' });
    res.status(200).json(updated);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la mise à jour', error: error.message });
  }
};


exports.ScannerCertificat = async (req, res) => {
  const { certifId } = req.params;
  const { newName } = req.body;

  try {
    // 1️⃣ Récupérer le certificat depuis MongoDB
    const certif = await Certificat.findById(certifId);
    if (!certif) return res.status(404).send('Certificat non trouvé');

    // 2️⃣ Construire le chemin local vers l'image
    const imageRelativePath = certif.image.replace(/^http:\/\/localhost:3000/, '');
    const imgPath = path.join(__dirname, '..', imageRelativePath);

    // 3️⃣ Vérifier si l'image existe
    if (!fs.existsSync(imgPath)) {
      return res.status(404).send('Image non trouvée sur le disque');
    }

    // 4️⃣ Prétraitement de l'image avec sharp
    const imageBuffer = await sharp(imgPath)
      .grayscale()        // Convertir en niveaux de gris
      .normalize()        // Normaliser pour réduire les variations de luminosité
      .sharpen()          // Améliorer la netteté de l'image
      .toBuffer();

    // 5️⃣ OCR avec Tesseract
    const { data } = await Tesseract.recognize(imageBuffer, 'fra+eng', {
      logger: m => console.log(m), // Affiche la progression
    });

    console.log("Texte OCR détecté :\n", data.text);

    // 6️⃣ Vérifier si le texte contient "PersonneCertife"
    if (!data.text || !data.text.includes("PersonneCertife")) {
      return res.status(400).send("Mot 'PersonneCertife' non trouvé dans l'image.");
    }

    // 7️⃣ Coordonnées du texte à remplacer (ajustez selon la position exacte dans l'image)
    const posX = 800;
    const posY = 750;
    const width = 500;
    const height = 70;

    // 8️⃣ Création du fond blanc pour effacer l’ancien nom
    const svgBackground = `<svg width="${width}" height="${height}">
      <rect width="100%" height="100%" fill="white"/>
    </svg>`;

    // 9️⃣ Création du nouveau texte SVG à insérer
    const svgText = `<svg width="${width}" height="${height}">
      <text x="0" y="${height * 0.8}" font-size="${height * 0.8}" fill="black">${newName}</text>
    </svg>`;

    // 🔟 Génération de l’image finale avec texte modifié
    const outPath = path.join(__dirname, '..', 'uploads', 'imagesCertif', `certif_${certifId}_${Date.now()}.png`);
    await sharp(imgPath)
      .composite([
        { input: Buffer.from(svgBackground), left: posX, top: posY },
        { input: Buffer.from(svgText),       left: posX, top: posY }
      ])
      .toFile(outPath);

    // 1️⃣1️⃣ Mise à jour du certificat dans la base de données
    certif.image = `http://localhost:3000/uploads/imagesCertif/${path.basename(outPath)}`;
    certif.NameUser = newName;
    await certif.save();

    // 1️⃣2️⃣ Réponse au client
    res.json({ message: 'Nom remplacé avec succès', imagePath: certif.image });

  } catch (err) {
    console.error('Erreur OCR : ', err);
    res.status(500).send('Erreur serveur');
  }
};
exports.getCertifByIdFormation = async (req, res) => {
  try {
    const { idFormation } = req.params;

    if (!idFormation) {
      return res.status(400).json({ message: 'idFormation est requis.' });
    }

    // Rechercher tous les certificats pour cette formation
    const certificats = await Certificat.find({ idFormation })
      .populate({
        path: 'idFormation',
        select: 'title description'
      });

    if (!certificats || certificats.length === 0) {
      return res.status(404).json({ message: 'Aucun certificat trouvé pour cette formation.' });
    }
    console.log(certificats)

    res.status(200).json(certificats);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: 'Erreur lors de la récupération des certificats par idFormation',
      error: error.message
    });
  }
};


exports.updateCertifiedPersonValueByIdFormation = async (req, res) => {
  try {
    const { idFormation } = req.params;
    const { valeur } = req.body;

    // Validation des entrées
    if (!idFormation) {
      return res.status(400).json({ message: 'idFormation est requis.' });
    }

    if (valeur === undefined) {
      return res.status(400).json({ message: 'Le champ "valeur" est requis.' });
    }

    // Trouver le certificat correspondant à la formation
    const certificat = await Certificat.findOne({ idFormation });

    if (!certificat) {
      return res.status(404).json({ message: 'Certificat non trouvé pour cette formation.' });
    }

    // Gestion des références (Map ou Object)
    let references = certificat.references;
    if (references instanceof Map) {
      references = Object.fromEntries(references);
    } else if (typeof references !== 'object') {
      references = {};
    }

    // Mise à jour de la valeur
    if (!references["Personne Certifiée"]) {
      references["Personne Certifiée"] = { valeur, x: 0, y: 0 };
    } else {
      references["Personne Certifiée"].valeur = valeur;
      // Conservation des valeurs existantes
      references["Personne Certifiée"].x = references["Personne Certifiée"].x || 0;
      references["Personne Certifiée"].y = references["Personne Certifiée"].y || 0;
    }

    // Sauvegarde des modifications
    certificat.references = references;
    const updatedCertificat = await certificat.save();

    return res.status(200).json({
      message: "Valeur mise à jour avec succès",
      certificat: updatedCertificat
    });

  } catch (error) {
    console.error("Erreur détaillée:", error);
    res.status(500).json({ 
      message: "Erreur interne du serveur",
      error: error.message 
    });
  }
};