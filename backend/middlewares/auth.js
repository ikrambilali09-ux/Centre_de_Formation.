const jwt = require('jsonwebtoken');

// Utilisation : auth('admin') ou auth('formateur', 'admin')
module.exports = (...roles) => (req, res, next) => {
  try {
    const token = req.headers.authorization.split(' ')[1];
    req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ erreur: 'Connexion requise' });
  }
  if (roles.length && !roles.includes(req.user.role))
    return res.status(403).json({ erreur: 'Accès refusé' });
  next();
};
