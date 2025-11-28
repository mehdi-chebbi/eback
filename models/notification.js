// models/Notification.js
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  utilisateur: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },
  date: {
    type: Date,
    default: Date.now
  },
}, {
  versionKey: false // Désactive le champ __v
});


// Formatage automatique avant sauvegarde
notificationSchema.pre('save', function(next) {
  if (this.message) {
    this.message = this.message.trim();
    // Capitalize first letter
    this.message = this.message.charAt(0).toUpperCase() + this.message.slice(1);
  }
  next();
});

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;