// routes/forumTopics.js
const express = require("express");
const { protect } = require("../middlewares/authMiddleware");
const {
  getAllTopics,
  createTopic,
  addPostToTopic,
  markAsSolution,
  getAllPostByTopicId,
  incrementViews,
  supprimerPostFromTopic,
  updateTopic,
  deleteForum
}= require('../controllers/forumController');


const router = express.Router();
router.get('/',protect, getAllTopics);
router.post('/topics',protect, createTopic);
router.put('/topicsUpdate/:id',protect, updateTopic );
router.delete('/topics/:topicId/posts/:postId',supprimerPostFromTopic);
router.delete("/topics/:topicId", protect,deleteForum);
router.post('/:topicId',protect,  addPostToTopic);
router.patch('/:postId/solution',protect, markAsSolution);
router.get("/topics/:topicId/posts",protect, getAllPostByTopicId);
router.patch('/:id/views',protect, incrementViews);
module.exports = router;