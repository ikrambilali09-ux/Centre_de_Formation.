const router = require('express').Router();
const db = require('../config/db');
const auth = require('../middlewares/auth');

router.get('/', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM domaines ORDER BY nom');
  res.json(rows);
});

router.post('/', auth('admin'), async (req, res) => {
  const { nom, parent_id } = req.body;
  if (!nom?.trim()) return res.status(400).json({ erreur: 'Nom obligatoire' });
  await db.query('INSERT INTO domaines (nom, parent_id) VALUES (?,?)', [nom.trim(), parent_id || null]);
  res.status(201).json({ message: 'Ajouté' });
});

router.put('/:id', auth('admin'), async (req, res) => {
  const nom = req.body.nom?.trim();
  if (!nom) return res.status(400).json({ erreur: 'Nom obligatoire' });
  await db.query('UPDATE domaines SET nom = ? WHERE id = ?', [nom, req.params.id]);
  res.json({ message: 'Modifié' });
});

router.delete('/:id', auth('admin'), async (req, res) => {
  try {
    await db.query('DELETE FROM domaines WHERE id = ?', [req.params.id]);
    res.json({ message: 'Supprimé' });
  } catch {
    res.status(409).json({ erreur: 'Domaine utilisé par un module' });
  }
});

module.exports = router;
