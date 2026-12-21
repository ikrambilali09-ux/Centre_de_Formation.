const router = require('express').Router();
const db = require('../config/db');
const auth = require('../middlewares/auth');

// Toute modification renvoie le module en validation
const resoumettre = (id) => db.query("UPDATE modules SET statut = 'en_attente', motif_refus = NULL WHERE id = ?", [id]);

// Retrouve le module concerné et vérifie qu'il appartient au formateur connecté
const requetes = {
  module: 'SELECT m.id FROM modules m WHERE m.id = ? AND m.formateur_id = ?',
  chapitre: 'SELECT m.id FROM modules m JOIN chapitres c ON c.module_id = m.id WHERE c.id = ? AND m.formateur_id = ?',
  element: `SELECT m.id FROM modules m JOIN chapitres c ON c.module_id = m.id
    JOIN elements e ON e.chapitre_id = c.id WHERE e.id = ? AND m.formateur_id = ?`,
};
const proprietaire = (type) => [auth('formateur'), async (req, res, next) => {
  const [[m]] = await db.query(requetes[type], [req.params.id, req.user.id]);
  if (!m) return res.status(403).json({ erreur: 'Accès refusé' });
  req.moduleId = m.id;
  next();
}];

// Exécute une modification puis remet le module en attente
const modifier = async (req, res, sql, valeurs) => {
  await db.query(sql, valeurs);
  await resoumettre(req.moduleId);
  res.json({ message: 'Enregistré' });
};
const elementValide = ({ titre, duree_minutes }) => titre?.trim() && Number.isInteger(duree_minutes) && duree_minutes > 0;
const refus = (res) => res.status(400).json({ erreur: 'Données invalides' });

router.get('/', auth('admin', 'formateur'), async (req, res) => {
  const admin = req.user.role === 'admin';
  const [modules] = await db.query(
    `SELECT m.*, d.nom AS domaine, CONCAT(u.prenom, ' ', u.nom) AS formateur
     FROM modules m JOIN domaines d ON d.id = m.domaine_id JOIN users u ON u.id = m.formateur_id
     ${admin ? '' : 'WHERE m.formateur_id = ?'} ORDER BY m.id DESC`, [req.user.id]);
  const [chapitres] = await db.query('SELECT * FROM chapitres ORDER BY id');
  const [elements] = await db.query('SELECT * FROM elements ORDER BY id');
  res.json(modules.map((m) => ({
    ...m,
    chapitres: chapitres.filter((c) => c.module_id === m.id)
      .map((c) => ({ ...c, elements: elements.filter((e) => e.chapitre_id === c.id) })),
  })));
});

router.post('/', auth('formateur'), async (req, res) => {
  const [[f]] = await db.query('SELECT statut FROM formateurs WHERE user_id = ?', [req.user.id]);
  if (f?.statut !== 'valide') return res.status(403).json({ erreur: 'Votre compte doit être validé' });
  const { titre, description, domaine_id } = req.body;
  if (!titre?.trim() || !domaine_id) return refus(res);
  await db.query('INSERT INTO modules (formateur_id, domaine_id, titre, description) VALUES (?,?,?,?)',
    [req.user.id, domaine_id, titre.trim(), description || null]);
  res.status(201).json({ message: 'Module créé' });
});

router.put('/:id', proprietaire('module'), (req, res) => req.body.titre?.trim()
  ? modifier(req, res, 'UPDATE modules SET titre = ? WHERE id = ?', [req.body.titre, req.params.id]) : refus(res));
router.delete('/:id', proprietaire('module'), async (req, res) => {
  await db.query('DELETE FROM modules WHERE id = ?', [req.params.id]);
  res.json({ message: 'Supprimé' });
});

router.post('/:id/chapitres', proprietaire('module'), (req, res) => req.body.titre?.trim()
  ? modifier(req, res, 'INSERT INTO chapitres (module_id, titre) VALUES (?,?)', [req.params.id, req.body.titre]) : refus(res));
router.put('/chapitres/:id', proprietaire('chapitre'), (req, res) => req.body.titre?.trim()
  ? modifier(req, res, 'UPDATE chapitres SET titre = ? WHERE id = ?', [req.body.titre, req.params.id]) : refus(res));
router.delete('/chapitres/:id', proprietaire('chapitre'), (req, res) =>
  modifier(req, res, 'DELETE FROM chapitres WHERE id = ?', [req.params.id]));

router.post('/chapitres/:id/elements', proprietaire('chapitre'), (req, res) => elementValide(req.body)
  ? modifier(req, res, 'INSERT INTO elements (chapitre_id, titre, duree_minutes) VALUES (?,?,?)',
    [req.params.id, req.body.titre, req.body.duree_minutes]) : refus(res));
router.delete('/elements/:id', proprietaire('element'), (req, res) =>
  modifier(req, res, 'DELETE FROM elements WHERE id = ?', [req.params.id]));

router.patch('/:id/statut', auth('admin'), async (req, res) => {
  const { statut, motif } = req.body;
  if (!['valide', 'refuse'].includes(statut) || (statut === 'refuse' && !motif?.trim()))
    return res.status(400).json({ erreur: 'Précisez le motif du refus' });
  await db.query('UPDATE modules SET statut = ?, motif_refus = ? WHERE id = ?',
    [statut, statut === 'refuse' ? motif : null, req.params.id]);
  res.json({ message: 'Statut mis à jour' });
});

module.exports = router;
