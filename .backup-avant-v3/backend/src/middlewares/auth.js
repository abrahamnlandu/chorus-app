import jwt from 'jsonwebtoken';

/**
 * Rôles de l'application
 *  - admin      : administrateur, accès complet
 *  - dirigeant  : dirige la chorale (répétitions, cultes, devoirs)
 *  - chef       : ancien nom de « dirigeant », conservé pour les comptes existants
 *  - partitions : gestionnaire des partitions
 *  - choriste   : membre de la chorale
 */
export const ROLES = ['admin', 'dirigeant', 'chef', 'partitions', 'choriste'];
export const DIRECTION = ['admin', 'dirigeant', 'chef'];

export const protect = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Non autorisé' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    res.status(401).json({ message: 'Session expirée, veuillez vous reconnecter' });
  }
};

// « chef » et « dirigeant » sont équivalents
export const authorize = (...roles) => {
  const allowed = new Set(roles);
  if (allowed.has('chef') || allowed.has('dirigeant')) { allowed.add('chef'); allowed.add('dirigeant'); }
  return (req, res, next) => {
    if (!allowed.has(req.user.role)) {
      return res.status(403).json({ message: 'Vous n\'avez pas les droits pour cette action' });
    }
    next();
  };
};

export const isDirection = (user) => DIRECTION.includes(user?.role);
