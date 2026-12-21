const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

router.post('/inscription', async (req, res) => {
  const { nom, prenom, email, telephone, motDePasse, role, qualifications, experiences } = req.body;
  if (!nom || !prenom || !email || !motDePasse || motDePasse.length < 6)
    return res.status(400).json({ erreur: 'Champs manquants ou mot de passe trop court' });
  // Personne ne peut s'inscrire comme admin
  const roleFinal = role === 'formateur' ? 'formateur' : 'apprenant';
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    const hash = await bcrypt.hash(motDePasse, 10);
    const [r] = await conn.query(
      'INSERT INTO users (nom, prenom, email, telephone, mot_de_passe, role) VALUES (?,?,?,?,?,?)',
      [nom, prenom, email, telephone || null, hash, roleFinal]
    );
    if (roleFinal === 'formateur')
      await conn.query(
        'INSERT INTO formateurs (user_id, qualifications, experiences) VALUES (?,?,?)',
        [r.insertId, qualifications || null, experiences || null]
      );
    await conn.commit();
    res.status(201).json({ message: 'Compte créé' });
  } catch (err) {
    if (conn) await conn.rollback();
    const doublon = err.code === 'ER_DUP_ENTRY';
    res.status(doublon ? 409 : 500).json({ erreur: doublon ? 'Email déjà utilisé' : 'Erreur serveur' });
  } finally {
    if (conn) conn.release();
  }
});

router.post('/connexion', async (req, res) => {
  try {
    const { email, motDePasse } = req.body;
    const [[user]] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (!user || !(await bcrypt.compare(motDePasse || '', user.mot_de_passe)))
      return res.status(401).json({ erreur: 'Email ou mot de passe incorrect' });
    const { id, nom, prenom, role } = user;
    const token = jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, user: { id, nom, prenom, role } });
  } catch {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

module.exports = router;
