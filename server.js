const http = require('http');
const app = require('./app');
const { Server } = require('socket.io');

// Crée le serveur HTTP
const server = http.createServer(app);

// Instancie Socket.IO
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:4200',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// WebSocket – logique
app.set('io', io);  

// Routes
const avisRouter = require("./routes/AvisRouter"); // Route pour l'avis
app.use('/Avis', avisRouter);
// Démarrer serveur
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Serveur backend en écoute sur http://localhost:${PORT}`);
});
