const router = require('express').Router();
const db = require('../config/db');
const auth = require('../middlewares/auth');

const erreur = (res, code, texte) => res.status(code).json({ erreur: texte });

// Le formateur doit être propriétaire de la séance
const formateur = [auth('formateur'), async (req, res, next) => {
  const [[s]] = await db.query(
    `SELECT s.id, m.titre, s.date_seance = CURDATE() AS aujourdhui FROM seances s JOIN modules m ON m.id = s.module_id
     WHERE s.id = ? AND m.formateur_id = ?`, [req.params.id, req.user.id]);
  if (!s) return erreur(res, 403, 'Accès refusé');
  req.seance = s;
  next();
}];

// L'apprenant doit être inscrit à la séance
const inscrit = [auth('apprenant'), async (req, res, next) => {
  const [[s]] = await db.query(
    `SELECT i.mode, TIMESTAMP(s.date_seance, s.heure_debut) <= NOW() AS commencee,
       TIMESTAMP(s.date_seance, s.heure_fin) <= NOW() AS terminee
     FROM seances s JOIN inscriptions i ON i.seance_id = s.id WHERE s.id = ? AND i.apprenant_id = ?`,
    [req.params.id, req.user.id]);
  if (!s) return erreur(res, 403, "Vous n'êtes pas inscrit");
  req.seance = s;
  next();
}];

async function questionsDe(seanceId, avecReponse) {
  const [questions] = await db.query('SELECT * FROM questions WHERE seance_id = ? ORDER BY id', [seanceId]);
  const [props] = await db.query(
    'SELECT p.* FROM propositions p JOIN questions q ON q.id = p.question_id WHERE q.seance_id = ? ORDER BY p.id', [seanceId]);
  return questions.map((q) => ({
    ...q,
    propositions: props.filter((p) => p.question_id === q.id)
      .map((p) => ({ id: p.id, texte: p.texte, ...(avecReponse && { correcte: !!p.correcte }) })),
  }));
}
const aDesResultats = async (id) => (await db.query('SELECT 1 FROM resultats WHERE seance_id = ? LIMIT 1', [id]))[0].length > 0;

// ---------- Formateur ----------
router.get('/:id/suivi', formateur, async (req, res) => {
  const id = req.params.id;
  const nom = "CONCAT(u.prenom, ' ', u.nom) AS nom";
  const [resultats] = await db.query(`SELECT u.id, ${nom}, r.score FROM resultats r JOIN users u ON u.id = r.apprenant_id WHERE r.seance_id = ?`, [id]);
  const [evaluations] = await db.query(`SELECT u.id, ${nom}, e.note, e.commentaire FROM evaluations e JOIN users u ON u.id = e.apprenant_id WHERE e.seance_id = ?`, [id]);
  const [apprenants] = await db.query(`SELECT u.id, ${nom} FROM inscriptions i JOIN users u ON u.id = i.apprenant_id WHERE i.seance_id = ? AND i.mode = 'distance'`, [id]);
  const [verifications] = await db.query("SELECT id, TIME_FORMAT(lancee_le, '%H:%i:%s') AS heure FROM verifications WHERE seance_id = ? ORDER BY id", [id]);
  const [presences] = await db.query('SELECT p.verification_id, p.apprenant_id FROM presences p JOIN verifications v ON v.id = p.verification_id WHERE v.seance_id = ?', [id]);
  const moyenne = evaluations.length ? evaluations.reduce((s, e) => s + e.note, 0) / evaluations.length : 0;
  res.json({ titre: req.seance.titre, questions: await questionsDe(id, true), resultats, evaluations, moyenne, apprenants, verifications, presences });
});

router.post('/:id/questions', formateur, async (req, res) => {
  const { enonce, propositions = [], bonne, points } = req.body;
  if (!enonce?.trim() || propositions.length < 2 || !propositions[bonne] || !(points > 0))
    return erreur(res, 400, 'Question incomplète');
  if (await aDesResultats(req.params.id)) return erreur(res, 409, 'Des apprenants ont déjà répondu');
  const [r] = await db.query('INSERT INTO questions (seance_id, enonce, points) VALUES (?,?,?)', [req.params.id, enonce, points]);
  await db.query('INSERT INTO propositions (question_id, texte, correcte) VALUES ?',
    [propositions.map((t, i) => [r.insertId, t, i === bonne])]);
  res.status(201).json({ message: 'Question ajoutée' });
});

router.delete('/:id/questions/:qid', formateur, async (req, res) => {
  if (await aDesResultats(req.params.id)) return erreur(res, 409, 'Des apprenants ont déjà répondu');
  await db.query('DELETE FROM questions WHERE id = ? AND seance_id = ?', [req.params.qid, req.params.id]);
  res.json({ message: 'Supprimée' });
});

router.post('/:id/verification', formateur, async (req, res) => {
  if (!req.seance.aujourdhui) return erreur(res, 409, 'Possible seulement le jour de la séance');
  const delai = 30;
  const [r] = await db.query('INSERT INTO verifications (seance_id, delai_secondes) VALUES (?,?)', [req.params.id, delai]);
  const [liste] = await db.query("SELECT apprenant_id FROM inscriptions WHERE seance_id = ? AND mode = 'distance'", [req.params.id]);
  liste.forEach((a) => req.app.get('io').to(`user:${a.apprenant_id}`)
    .emit('verification', { id: r.insertId, titre: req.seance.titre, delai }));
  res.status(201).json({ message: `Vérification envoyée à ${liste.length} apprenant(s)` });
});

// ---------- Apprenant ----------
router.post('/presence/:vid', auth('apprenant'), async (req, res) => {
  const [[v]] = await db.query(
    `SELECT m.formateur_id FROM verifications v JOIN seances s ON s.id = v.seance_id JOIN modules m ON m.id = s.module_id
     JOIN inscriptions i ON i.seance_id = s.id AND i.apprenant_id = ? AND i.mode = 'distance'
     WHERE v.id = ? AND TIMESTAMPDIFF(SECOND, v.lancee_le, NOW()) <= v.delai_secondes`, [req.user.id, req.params.vid]);
  if (!v) return erreur(res, 409, 'Délai dépassé');
  await db.query('INSERT IGNORE INTO presences (verification_id, apprenant_id) VALUES (?,?)', [req.params.vid, req.user.id]);
  req.app.get('io').to(`user:${v.formateur_id}`).emit('presence');
  res.json({ message: 'Présence confirmée' });
});

router.get('/:id', inscrit, async (req, res) => {
  const cle = [req.params.id, req.user.id];
  const [[resultat]] = await db.query('SELECT score FROM resultats WHERE seance_id = ? AND apprenant_id = ?', cle);
  const [[evaluation]] = await db.query('SELECT note, commentaire FROM evaluations WHERE seance_id = ? AND apprenant_id = ?', cle);
  const questions = req.seance.commencee ? await questionsDe(req.params.id, false) : [];
  res.json({ ...req.seance, questions, resultat, evaluation });
});

router.post('/:id/qcm', inscrit, async (req, res) => {
  if (!req.seance.commencee) return erreur(res, 409, "La séance n'a pas commencé");
  const questions = await questionsDe(req.params.id, true);
  if (!questions.length) return erreur(res, 409, 'Aucun QCM');
  const score = questions.reduce((total, q) =>
    total + (q.propositions.find((p) => p.correcte)?.id === req.body.reponses?.[q.id] ? q.points : 0), 0);
  try {
    await db.query('INSERT INTO resultats VALUES (?,?,?)', [req.params.id, req.user.id, score]);
    res.json({ score });
  } catch {
    erreur(res, 409, 'Vous avez déjà répondu');
  }
});

router.post('/:id/evaluation', inscrit, async (req, res) => {
  if (!req.seance.terminee) return erreur(res, 409, "La séance n'est pas terminée");
  // À distance : il faut avoir confirmé sa présence au moins une fois, si des vérifications ont eu lieu
  const [[p]] = await db.query(
    `SELECT COUNT(*) AS lancees, COUNT(p.apprenant_id) AS confirmees FROM verifications v
     LEFT JOIN presences p ON p.verification_id = v.id AND p.apprenant_id = ? WHERE v.seance_id = ?`,
    [req.user.id, req.params.id]);
  if (req.seance.mode === 'distance' && p.lancees && !p.confirmees) return erreur(res, 403, "Vous n'avez pas participé");
  const { note, commentaire } = req.body;
  if (![1, 2, 3, 4, 5].includes(note)) return erreur(res, 400, 'Choisissez une note');
  try {
    await db.query('INSERT INTO evaluations VALUES (?,?,?,?)', [req.params.id, req.user.id, note, commentaire || null]);
    res.json({ message: 'Merci' });
  } catch {
    erreur(res, 409, 'Vous avez déjà évalué cette séance');
  }
});

module.exports = router;
