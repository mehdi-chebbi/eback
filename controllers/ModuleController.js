const Module = require("../models/Module");
const Formation = require("../models/Formation");

const AddModule = async (req, res) => {
    try {
        const { formationId } = req.params; // Récupération de l'ID de la formation depuis les paramètres
        const { titre } = req.body; // Récupération des données du module

        // Vérifier si la formation existe
        const formation = await Formation.findById(formationId);
        if (!formation) {
            return res.status(404).json({ message: "Formation non trouvée" });
        }

        // Créer et enregistrer le nouveau module
        const newModule = new Module({ titre , lecons: [] });
        await newModule.save();

        // Ajouter le module à la formation
        formation.modules.push(newModule._id);
        await formation.save();

        res.status(201).json({
            message: "Module ajouté à la formation avec succès",
            module: newModule,
            moduleId: newModule._id,
            formation
        });
    } catch (error) {
        console.error("Erreur lors de l'ajout du module :", error);
        res.status(500).json({ error: error.message });
    }
};

const deleteModule = async (req, res) => {
    try {
        const { formationId, moduleId } = req.params;

        // Vérifier si la formation existe
        const formation = await Formation.findById(formationId);
        if (!formation) {
            return res.status(404).json({ message: "Formation non trouvée" });
        }

        // Vérifier si le module existe
        const module = await Module.findById(moduleId);
        if (!module) {
            return res.status(404).json({ message: "Module non trouvé" });
        }

        // Supprimer le module de la base de données
        await Module.findByIdAndDelete(moduleId);

        // Retirer le module de la liste des modules de la formation
        formation.modules = formation.modules.filter(id => id.toString() !== moduleId);
        await formation.save();

        res.status(200).json({ message: "Module supprimé avec succès" });
    } catch (error) {
        console.error("Erreur lors de la suppression du module :", error);
        res.status(500).json({ error: error.message });
    }
};

const updateModule = async (req, res) => {
    try {
        const { moduleId } = req.params;
        const { titre } = req.body;

        // Vérifier si le module existe
        const module = await Module.findById(moduleId);
        if (!module) {
            return res.status(404).json({ message: "Module non trouvé" });
        }

        // Mettre à jour le titre du module
        module.titre = titre || module.titre;
        await module.save();

        res.status(200).json({
            message: "Module mis à jour avec succès",
            module
        });
    } catch (error) {
        console.error("Erreur lors de la mise à jour du module :", error);
        res.status(500).json({ error: error.message });
    }
};

module.exports = { AddModule,updateModule,deleteModule };
