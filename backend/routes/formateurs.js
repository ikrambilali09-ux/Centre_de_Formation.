const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const db = require('../config/db');
const auth = require('../middlewares/auth');

const dossier = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(dossier, { recursive: true });
const types = { 'image/jpeg': '.jpg', 'image/png': '.png' };
const upload = multer({
  storage: multer.diskStorage({
    destination: dossier,
    filename: (req, file, cb) => cb(null, `${req.user.id}-${Date.now()}${types[file.mimetype]}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, file.mimetype in types),
});

// Liste des formateurs avec leurs spécialités
const requete = `
  SELECT u.id, u.nom, u.prenom, u.email, u.telephone, f.photo, f.qualifications, f.experiences, f.statut,
    GROUP_CONCAT(d.id) AS domaine_ids, GROUP_CONCAT(d.nom SEPARATOR ', ') AS specialites
  FROM formateurs f
  JOIN users u ON u.id = f.user_id
  LEFT JOIN formateur_domaines fd ON fd.formateur_id = f.user_id
  LEFT JOIN domaines d ON d.id = fd.domaine_id`;

router.get('/', auth('admin'), async (req, res) => {
  const [rows] = await db.query(`${requete} GROUP BY u.id ORDER BY u.id DESC`);
  res.json(rows);
});

router.get('/moi', auth('formateur'), async (req, res) => {
  const [[moi]] = await db.query(`${requete} WHERE u.id = ? GROUP BY u.id`, [req.user.id]);
  res.json(moi);
});

router.put('/moi', auth('formateur'), upload.single('photo'), async (req, res) => {
  const { qualifications, experiences, domaines } = req.body;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    // Un profil refusé repasse en attente après modification
    await conn.query(
      `UPDATE formateurs SET qualifications = ?, experiences = ?, photo = COALESCE(?, photo),
       statut = IF(statut = 'refuse', 'en_attente', statut) WHERE user_id = ?`,
      [qualifications, experiences, req.file?.filename || null, req.user.id]
    );
    await conn.query('DELETE FROM formateur_domaines WHERE formateur_id = ?', [req.user.id]);
    for (const id of JSON.parse(domaines || '[]'))
      await conn.query('INSERT INTO formateur_domaines VALUES (?,?)', [req.user.id, id]);
    await conn.commit();
    res.json({ message: 'Profil enregistré' });
  } catch {
    await conn.rollback();
    res.status(500).json({ erreur: 'Enregistrement impossible' });
  } finally {
    conn.release();
  }
});

router.patch('/:id/statut', auth('admin'), async (req, res) => {
  const { statut } = req.body;
  if (!['valide', 'refuse'].includes(statut)) return res.status(400).json({ erreur: 'Statut invalide' });
  await db.query('UPDATE formateurs SET statut = ? WHERE user_id = ?', [statut, req.params.id]);
  res.json({ message: 'Statut mis à jour' });
});

module.exports = router;
