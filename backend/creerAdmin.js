// Utilisation : node creerAdmin.js email motdepasse
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./config/db');

(async () => {
  const [email, mdp] = process.argv.slice(2);
  if (!email || !mdp) console.log('Utilisation : node creerAdmin.js email motdepasse');
  else {
    await db.query(
      'INSERT INTO users (nom, prenom, email, mot_de_passe, role) VALUES (?,?,?,?,?)',
      ['Admin', 'Principal', email, await bcrypt.hash(mdp, 10), 'admin']
    );
    console.log('Administrateur créé');
  }
  await db.end();
})();
