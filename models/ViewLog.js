const mongoose = require('mongoose');

const viewLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'ForumTopic', required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ViewLog', viewLogSchema);