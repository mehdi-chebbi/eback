// controllers/notificationController.js
const Notification = require('../models/notification');
const User = require('../models/User');

exports.addNotification = async (req, res) => {
  try {
    const { utilisateur, message } = req.body;

    if (!utilisateur || !message) {
      return res.status(400).json({ success: false, message: 'Champs manquants' });
    }

    const notification = new Notification({ utilisateur, message });
    await notification.save();

    // Re-populate pour renvoyer directement les infos enrichies
    const notificationWithUser = await Notification.findById(notification._id)
      .populate('utilisateur', 'nom prenom photo');

    res.status(201).json({ success: true, data: notificationWithUser });
  } catch (err) {
    console.error('Erreur lors de l’ajout de la notification :', err);
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
};
exports.getNotifications = async (req, res) => {
    try {
      const notifications = await Notification.aggregate([
        {
          $project: {
            utilisateur: 1,
            message: 1,
            date: 1,
            roundedDate: {
              $toDate: {
                $subtract: [
                  { $toLong: "$date" },
                  { $mod: [{ $toLong: "$date" }, 1000] } // enlève les millisecondes
                ]
              }
            }
          }
        },
        {
          $group: {
            _id: {
              utilisateur: "$utilisateur",
              message: "$message",
              date: "$roundedDate"
            },
            doc: { $first: "$$ROOT" }
          }
        },
        {
          $replaceRoot: { newRoot: "$doc" }
        },
        {
          $sort: { date: -1 }
        },
        {
          $limit: 10
        }
      ]);
  
      const populated = await Notification.populate(notifications, {
        path: 'utilisateur',
        select: 'nom prenom photo'
      });
  
      res.status(200).json({ success: true, data: populated });
    } catch (err) {
      console.error('Erreur lors de la récupération des notifications :', err);
      res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
    }
  };
  
  
  