const router = require('express').Router();
const db = require('../config/db');
const auth = require('../middlewares/auth');

const base = `
  SELECT s.id, DATE_FORMAT(s.date_seance, '%Y-%m-%d') AS date, TIME_FORMAT(s.heure_debut, '%H:%i') AS debut,
    TIME_FORMAT(s.heure_fin, '%H:%i') AS fin, TIMESTAMPDIFF(MINUTE, CONCAT(s.date_seance, ' ', s.heure_debut),
    CONCAT(s.date_seance, ' ', s.heure_fin)) AS duree, s.tarif, s.mode, s.places,
    s.places - (SELECT COUNT(*) FROM inscriptions i WHERE i.seance_id = s.id) AS restantes,
    m.titre, m.description, m.domaine_id, d.parent_id, d.nom AS domaine,
    m.formateur_id, CONCAT(u.prenom, ' ', u.nom) AS formateur
  FROM seances s JOIN modules m ON m.id = s.module_id JOIN domaines d ON d.id = m.domaine_id
  JOIN users u ON u.id = m.formateur_id JOIN formateurs f ON f.user_id = u.id`;

// Ajoute le programme (chapitres et éléments choisis) à chaque séance
async function avecProgramme(seances) {
  const [lignes] = await db.query(
    `SELECT se.seance_id, c.titre AS chapitre, e.titre, e.duree_minutes FROM seance_elements se
     JOIN elements e ON e.id = se.element_id JOIN chapitres c ON c.id = e.chapitre_id ORDER BY c.id, e.id`);
  return seances.map((s) => ({ ...s, programme: lignes.filter((l) => l.seance_id === s.id) }));
}

// Public : seuls les contenus validés et les séances à venir
router.get('/', async (req, res) => {
  const [rows] = await db.query(`${base} WHERE m.statut = 'valide' AND f.statut = 'valide'
    AND s.date_seance >= CURDATE() ORDER BY s.date_seance, s.heure_debut`);
  res.json(await avecProgramme(rows));
});

router.get('/miennes', auth('formateur'), async (req, res) => {
  const [rows] = await db.query(`${base} WHERE m.formateur_id = ? ORDER BY s.date_seance DESC`, [req.user.id]);
  const [inscrits] = await db.query(
    `SELECT i.seance_id, i.mode, u.id, u.nom, u.prenom, u.email, u.telephone
     FROM inscriptions i JOIN users u ON u.id = i.apprenant_id`);
  res.json(rows.map((s) => ({ ...s, inscrits: inscrits.filter((i) => i.seance_id === s.id) })));
});

router.get('/inscriptions', auth('apprenant'), async (req, res) => {
  const [rows] = await db.query(
    `SELECT t.*, i.mode AS mon_mode FROM (${base}) t JOIN inscriptions i ON i.seance_id = t.id
     WHERE i.apprenant_id = ? ORDER BY t.date`, [req.user.id]);
  res.json(await avecProgramme(rows));
});

router.post('/', auth('formateur'), async (req, res) => {
  const { module_id, elements, date, debut, fin, tarif, mode, places } = req.body;
  if (!date || !debut || !fin || fin <= debut || !(tarif >= 0) || !(places > 0) || !elements?.length)
    return res.status(400).json({ erreur: 'Vérifiez la date, les horaires et les champs' });
  const [valides] = await db.query(
    `SELECT e.id FROM elements e JOIN chapitres c ON c.id = e.chapitre_id JOIN modules m ON m.id = c.module_id
     WHERE m.id = ? AND m.formateur_id = ? AND m.statut = 'valide' AND e.id IN (?)`,
    [module_id, req.user.id, elements]);
  if (valides.length !== elements.length)
    return res.status(403).json({ erreur: 'Choisissez un module validé et ses éléments' });
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.query(
      'INSERT INTO seances (module_id, date_seance, heure_debut, heure_fin, tarif, mode, places) VALUES (?,?,?,?,?,?,?)',
      [module_id, date, debut, fin, tarif, mode, places]);
    await conn.query('INSERT INTO seance_elements (seance_id, element_id) VALUES ?', [elements.map((id) => [r.insertId, id])]);
    await conn.commit();
    res.status(201).json({ message: 'Séance programmée' });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

router.delete('/:id', auth('formateur'), async (req, res) => {
  await db.query('DELETE s FROM seances s JOIN modules m ON m.id = s.module_id WHERE s.id = ? AND m.formateur_id = ?',
    [req.params.id, req.user.id]);
  res.json({ message: 'Supprimée' });
});

router.post('/:id/inscription', auth('apprenant'), async (req, res) => {
  const conn = await db.getConnection();
  const refuser = async (erreur) => { await conn.rollback(); res.status(409).json({ erreur }); };
  try {
    await conn.beginTransaction();
    // FOR UPDATE : deux personnes ne peuvent pas prendre la dernière place en même temps
    const [[s]] = await conn.query(
      `SELECT s.places, s.mode FROM seances s JOIN modules m ON m.id = s.module_id
       WHERE s.id = ? AND m.statut = 'valide' AND s.date_seance >= CURDATE() FOR UPDATE`, [req.params.id]);
    if (!s) return await refuser('Séance indisponible');
    const mode = s.mode === 'les_deux' ? req.body.mode : s.mode;
    if (!['presentiel', 'distance'].includes(mode)) return await refuser('Choisissez un mode');
    const [[{ n }]] = await conn.query('SELECT COUNT(*) AS n FROM inscriptions WHERE seance_id = ?', [req.params.id]);
    if (n >= s.places) return await refuser('Plus de places disponibles');
    await conn.query('INSERT INTO inscriptions (seance_id, apprenant_id, mode) VALUES (?,?,?)',
      [req.params.id, req.user.id, mode]);
    await conn.commit();
    res.status(201).json({ message: 'Inscription confirmée' });
  } catch (err) {
    await refuser(err.code === 'ER_DUP_ENTRY' ? 'Vous êtes déjà inscrit à cette séance' : 'Inscription impossible');
  } finally {
    conn.release();
  }
});

module.exports = router;
