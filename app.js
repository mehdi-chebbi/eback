const createError = require('http-errors');
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = require("./config/db");

// Connexion à MongoDB
connectDB();


const indexRouter = require('./routes/index');
const usersRouter = require('./routes/userRoutes');
const formationRoutes = require("./routes/FormationRoutes");
const ModuleRoutes = require("./routes/ModuleRoutes");
const LeconRoutes = require("./routes/LeconRoutes");
const QuizRouters = require("./routes/QuizRouter");
const AvisRouters = require("./routes/AvisRouter");
const certificatRoutes = require('./routes/certificatRoutes');
const NotifRouters = require("./routes/NotificationRouter");
const ForumRouters = require("./routes/ForumRouter");
const ParticipationRouter = require("./routes/ParticipationRoutes")
const app = express();

// Configuration du moteur de vue
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'twig');
app.use('/uploads', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', 'http://localhost:4200');
  res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  next();
}, express.static(path.join(__dirname, 'uploads')));


// Middlewares
app.use(cors({
  origin: 'http://192.168.0.181:81',
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  allowedHeaders: 'Content-Type,Authorization',
  credentials: true
}));

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use("/formations", formationRoutes);
app.use("/modules", ModuleRoutes);
app.use("/Lecon", LeconRoutes);
app.use("/Quiz", QuizRouters);
app.use("/certificats", certificatRoutes);
app.use("/Avis", AvisRouters);
app.use("/Notif", NotifRouters);
app.use("/Forum", ForumRouters);
app.use("/Participation", ParticipationRouter);
// Gestion des erreurs 404
app.use((req, res, next) => {
  next(createError(404, 'Page non trouvée'));
});

// Gestion centralisée des erreurs
app.use((err, req, res, next) => {
  console.error(`Erreur : ${err.message}`);

  res.status(err.status || 500).json({
    message: err.message,
    error: req.app.get('env') === 'development' ? err : {}, // Montrer les erreurs seulement en dev
  });
   const start = process.hrtime();
  res.on('finish', () => {
    const diff = process.hrtime(start);
    const timeInMs = diff[0] * 1e3 + diff[1] / 1e6;
    console.log(`${req.method} ${req.originalUrl} - ${timeInMs.toFixed(2)} ms`);
  });
  next();
});

module.exports = app;
