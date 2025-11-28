// models/ForumCategory.js
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const forumCategorySchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String },
  order: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ForumCategory', forumCategorySchema);