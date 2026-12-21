require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/domaines', require('./routes/domaines'));
app.use('/api/formateurs', require('./routes/formateurs'));

app.use('/api/modules', require('./routes/modules'));
app.use('/api/seances', require('./routes/seances'));
app.use('/api/tableau', require('./routes/tableau'));
app.use('/api/activites', require('./routes/activites'));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ erreur: 'Erreur serveur' });
});

const PORT = process.env.PORT || 5000;
// Temps réel : chaque utilisateur connecté rejoint sa propre salle
const http = require('http').createServer(app);
const io = require('socket.io')(http, { cors: { origin: 'http://localhost:5173' } });
app.set('io', io);
io.use((socket, next) => {
  try {
    socket.user = require('jsonwebtoken').verify(socket.handshake.auth.token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new Error('Connexion requise'));
  }
});
io.on('connection', (socket) => socket.join(`user:${socket.user.id}`));

http.on('error', (err) => console.error('Erreur :', err.message));
http.listen(PORT, () => {
  console.log(`API : http://localhost:${PORT}`);
});
