// controllers/forumTopicsController.js
const ForumTopic = require('../models/forumTopic');
const ForumCategory = require('../models/forumCategory');
const ForumPost = require('../models/forumPost');
const ViewLog = require('../models/ViewLog');
const forumTopic = require('../models/forumTopic');

// Lister tous les sujets
exports.getAllTopics = async (req, res) => {
  try {
    const topics = await ForumTopic.find()
      .populate('author', 'nom prenom photo')
      .sort({ createdAt: -1 });
    res.json(topics);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Créer un nouveau sujet
exports.createTopic = async (req, res) => {
    const { title, content, categoryId, tags, author } = req.body;
    
    try {
    
  
      const slug = title.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
  
      const newTopic = new ForumTopic({
        title,
        slug,
        content,
        author,
        //category: categoryId,
        tags: tags ? tags.split(',').map(tag => tag.trim()) : []
      });
  
      const savedTopic = await newTopic.save();
      res.status(201).json(savedTopic);
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  };

  

// Ajouter une réponse à un sujet
exports.addPostToTopic = async (req, res) => {
  try {
    const topic = await ForumTopic.findById(req.params.topicId);
    if (!topic) return res.status(404).json({ message: 'Topic not found' });

    const newPost = new ForumPost({
      content: req.body.content,
      author: req.body.id,
      topic: req.params.topicId
    });

    const savedPost = await newPost.save();
    
    // CORRECTION: Utilisation de la bonne méthode mongoose
    await ForumTopic.findByIdAndUpdate(req.params.topicId, { updatedAt: new Date() });

    res.status(201).json(savedPost);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
exports.supprimerPostFromTopic = async (req, res) => {
  try {
    const { topicId, postId } = req.params;

    // Vérifie que le topic existe
    const topic = await ForumTopic.findById(topicId);
    if (!topic) {
      return res.status(404).json({ message: 'Topic non trouvé' });
    }

    // Vérifie que le post existe
    const post = await ForumPost.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post non trouvé' });
    }

    // Supprime le post
    await ForumPost.findByIdAndDelete(postId);

    // Met à jour la date du topic
    await ForumTopic.findByIdAndUpdate(topicId, { updatedAt: new Date() });

    res.status(200).json({ message: 'Post supprimé avec succès' });
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de la suppression', error: err.message });
  }
};

// Marquer une réponse comme solution
exports.markAsSolution = async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.postId).populate('topic');
    if (!post) return res.status(404).json({ message: 'Post not found' });

    // Vérifier que l'utilisateur est l'auteur du sujet
    if (post.topic.author.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // D'abord, désactiver toutes les autres solutions pour ce sujet
    await ForumPost.updateMany(
      { topic: post.topic._id, _id: { $ne: post._id } },
      { $set: { isSolution: false } }
    );

    // Puis marquer cette réponse comme solution
    post.isSolution = true;
    const updatedPost = await post.save();
    
    res.json(updatedPost);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};


exports.getAllPostByTopicId = async (req, res) => {
  try {
    const topic = await ForumTopic.findById(req.params.topicId);
    if (!topic) return res.status(404).json({ message: "Topic not found" });

    const posts = await ForumPost.find({ topic: req.params.topicId }).populate("author", "nom prenom email photo");

    res.status(200).json(posts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Supprimer un topic de forum et tous les posts associés
exports.deleteForum = async (req, res) => {
  try {
    const topic = await ForumTopic.findById(req.params.topicId);
    if (!topic) return res.status(404).json({ message: "Topic not found" });

    // Supprimer tous les posts associés à ce topic
    await ForumPost.deleteMany({ topic: req.params.topicId });

    // Supprimer le topic lui-même
    await ForumTopic.findByIdAndDelete(req.params.topicId);

    res.status(200).json({ message: "Forum topic and its posts deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Dans votre contrôleur
exports.incrementViews = async (req, res) => {
  try {
    const { userId } = req.body;
    const topicId = req.params.id;

    // Vérifier si l'utilisateur a déjà vu ce topic
    const alreadyViewed = await ViewLog.exists({ userId, topicId });
    if (alreadyViewed) {
      return res.json({ message: 'View already counted' });
    }

    // Incrémenter les vues et enregistrer le log
    const topic = await forumTopic.findByIdAndUpdate(
      topicId,
      { $inc: { views: 1 } },
      { new: true }
    );

    await ViewLog.create({ userId, topicId });

    res.json(topic);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }



};

exports.updateTopic = async (req, res) => {
  const { id } = req.params;
  const { title, content, categoryId, tags, author } = req.body;

  try {
    // Générer un nouveau slug si le titre est modifié
    const slug = title.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');

    const updatedTopic = await ForumTopic.findByIdAndUpdate(
      id,
      {
        title,
        slug,
        content,
        author,
        //category: categoryId,
        tags: tags ? tags.split(',').map(tag => tag.trim()) : []
      },
      { new: true, runValidators: true }
    );

    if (!updatedTopic) {
      return res.status(404).json({ message: "Topic not found" });
    }

    res.status(200).json(updatedTopic);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
 };