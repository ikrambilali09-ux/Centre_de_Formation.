const router = require('express').Router();
const db = require('../config/db');
const auth = require('../middlewares/auth');

const compter = async (sql, valeurs) => (await db.query(sql, valeurs))[0][0].n;

router.get('/', auth('admin', 'formateur', 'apprenant'), async (req, res) => {
  const { id, role } = req.user;
  let chiffres;
  let listes = {};
  if (role === 'admin') {
    chiffres = {
      'Formateurs à valider': await compter("SELECT COUNT(*) n FROM formateurs WHERE statut = 'en_attente'"),
      'Contenus à valider': await compter("SELECT COUNT(*) n FROM modules WHERE statut = 'en_attente'"),
      Inscriptions: await compter('SELECT COUNT(*) n FROM inscriptions'),
      Utilisateurs: await compter('SELECT COUNT(*) n FROM users'),
      Séances: await compter('SELECT COUNT(*) n FROM seances'),
      Domaines: await compter('SELECT COUNT(*) n FROM domaines'),
    };
  } else if (role === 'formateur') {
    const jointure = 'JOIN seances s ON s.id = x.seance_id JOIN modules m ON m.id = s.module_id WHERE m.formateur_id = ?';
    const [[{ moyenne }]] = await db.query(`SELECT AVG(x.note) moyenne FROM evaluations x ${jointure}`, [id]);
    const lire = async (sql) => (await db.query(sql, [id]))[0];
    const champs = "x.id AS cle, m.titre, DATE_FORMAT(s.date_seance, '%Y-%m-%d') AS date, CONCAT(u.prenom, ' ', u.nom) AS nom";
    const de = (table, alias = 'x') => `FROM ${table} ${alias} JOIN seances s ON s.id = ${alias}.seance_id
      JOIN modules m ON m.id = s.module_id`;
    listes = {
      'Liste des inscrits': await lire(`SELECT ${champs}, u.email AS valeur ${de('inscriptions')}
        JOIN users u ON u.id = x.apprenant_id WHERE m.formateur_id = ? ORDER BY s.date_seance DESC`),
      'Résultats des QCM': await lire(`SELECT ${champs.replace('x.id AS cle, ', '')}, CONCAT(x.score, ' pt') AS valeur ${de('resultats')}
        JOIN users u ON u.id = x.apprenant_id WHERE m.formateur_id = ?`),
      'Suivi des présences': await lire(`SELECT ${champs.replace('x.id AS cle, ', '')},
        CONCAT(COUNT(p.apprenant_id), ' / ', COUNT(*), ' confirmation(s)') AS valeur ${de('inscriptions')}
        JOIN users u ON u.id = x.apprenant_id JOIN verifications v ON v.seance_id = s.id
        LEFT JOIN presences p ON p.verification_id = v.id AND p.apprenant_id = u.id
        WHERE m.formateur_id = ? AND x.mode = 'distance' GROUP BY x.id, m.titre, s.date_seance, u.prenom, u.nom`),
    };
    chiffres = {
      'Mes modules': await compter('SELECT COUNT(*) n FROM modules WHERE formateur_id = ?', [id]),
      'Mes séances': await compter('SELECT COUNT(*) n FROM seances s JOIN modules m ON m.id = s.module_id WHERE m.formateur_id = ?', [id]),
      Inscrits: await compter(`SELECT COUNT(*) n FROM inscriptions x ${jointure}`, [id]),
      'QCM répondus': await compter(`SELECT COUNT(*) n FROM resultats x ${jointure}`, [id]),
      'Note moyenne': moyenne ? Number(moyenne).toFixed(1) : '—',
    };
  } else {
    const champs = "m.titre, DATE_FORMAT(s.date_seance, '%Y-%m-%d') AS date";
    const jointure = 'JOIN seances s ON s.id = x.seance_id JOIN modules m ON m.id = s.module_id WHERE x.apprenant_id = ?';
    const lire = async (sql) => (await db.query(sql, [id]))[0];
    const fin = 'TIMESTAMP(s.date_seance, s.heure_fin)';
    listes = {
      'Mes prochaines séances': await lire(`SELECT ${champs} FROM inscriptions x ${jointure} AND ${fin} > NOW() ORDER BY s.date_seance`),
      'Historique des séances': await lire(`SELECT ${champs} FROM inscriptions x ${jointure} AND ${fin} <= NOW() ORDER BY s.date_seance DESC`),
      'Mes résultats aux QCM': await lire(`SELECT ${champs}, CONCAT(x.score, ' pt') AS valeur FROM resultats x ${jointure}`),
      'Mes évaluations': await lire(`SELECT ${champs}, CONCAT(x.note, ' / 5') AS valeur FROM evaluations x ${jointure}`),
    };
    chiffres = { 'Mes inscriptions': await compter('SELECT COUNT(*) n FROM inscriptions WHERE apprenant_id = ?', [id]) };
  }
  res.json({ chiffres, listes });
});

router.get('/utilisateurs', auth('admin'), async (req, res) => {
  const [rows] = await db.query('SELECT id, nom, prenom, email, telephone, role FROM users ORDER BY id DESC');
  res.json(rows);
});

// Un administrateur ne peut pas être supprimé
router.delete('/utilisateurs/:id', auth('admin'), async (req, res) => {
  try {
    await db.query("DELETE FROM users WHERE id = ? AND role <> 'admin'", [req.params.id]);
    res.json({ message: 'Utilisateur supprimé' });
  } catch {
    res.status(409).json({ erreur: 'Suppression impossible' });
  }
});

module.exports = router;
