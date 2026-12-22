import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ROLES, ROLES_DIRIGEANTS, peut, estDirigeant, choralesDe } from '../config/permissions.js';

export { ROLES, ROLES_DIRIGEANTS, peut, estDirigeant };

/** Rôles qui voient la chorale « côté direction » (admin compris) */
export const DIRECTION = ['admin', ...ROLES_DIRIGEANTS];
export const isDirection = (user) => DIRECTION.includes(user?.role);

/**
 * Vérifie le jeton puis relit le compte en base : un changement de rôle,
 * de délégation ou une désactivation s'applique immédiatement.
 */
export const protect = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Non autorisé' });
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Session expirée, veuillez vous reconnecter' });
  }
  try {
    const u = await User.findById(payload.id).select('nom email role delegations chorales aussiDirigeant choristeId actif')
      .populate('choristeId', 'sections').lean();
    if (!u) return res.status(401).json({ message: 'Compte introuvable' });
    if (u.actif === false) return res.status(403).json({ message: 'Ce compte est désactivé. Contactez l\'administrateur.' });
    req.user = {
      id: String(u._id),
      nom: u.nom,
      email: u.email,
      role: u.role,
      delegations: u.delegations || [],
      chorales: u.chorales || [],
      aussiDirigeant: !!u.aussiDirigeant,
      choristeId: u.choristeId ? String(u.choristeId._id || u.choristeId) : null,
      ficheSections: u.choristeId?.sections || []
    };
    // Chorale(s) qui concernent ce membre : voix, instrumentale ou les deux
    req.user.choralesConcernees = choralesDe(req.user);
    next();
  } catch (err) {
    next(err);
  }
};

const refus = (res) => res.status(403).json({ message: 'Vous n\'avez pas les droits pour cette action' });

/** Exige une autorisation (voir config/permissions.js) ; plusieurs = l'une d'elles suffit */
export const exiger = (...permissions) => (req, res, next) =>
  permissions.some((p) => peut(req.user, p)) ? next() : refus(res);

/** Ancienne forme, par liste de rôles (« chef » et « dirigeant » sont équivalents) */
export const authorize = (...roles) => {
  const allowed = new Set(roles);
  if (allowed.has('chef') || allowed.has('dirigeant')) { allowed.add('chef'); allowed.add('dirigeant'); }
  return (req, res, next) => (allowed.has(req.user.role) || req.user.role === 'admin' ? next() : refus(res));
};
