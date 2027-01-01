import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import { choralesDe } from '../config/permissions.js';

const signToken = (user) => jwt.sign(
  { id: user._id, role: user.role, nom: user.nom },
  process.env.JWT_SECRET,
  { expiresIn: '7d' }
);

const profil = (user) => ({
  id: user._id,
  _id: user._id,
  nom: user.nom,
  email: user.email,
  telephone: user.telephone,
  role: user.role,
  delegations: user.delegations || [],
  chorales: user.chorales || [],
  aussiDirigeant: !!user.aussiDirigeant,
  choristeId: user.choristeId,
  ficheSections: user.choristeId?.sections || [],
  // Chorale(s) qui concernent ce membre (planning, événements, discussions)
  choralesConcernees: choralesDe({ ...user.toObject?.() ?? user, ficheSections: user.choristeId?.sections || [] })
});

/**
 * Inscription publique : le tout premier compte peut choisir son rôle (création de l'administrateur).
 * Ensuite, les comptes créés ici sont toujours des comptes « choriste » ;
 * les autres rôles sont attribués par un administrateur (page Utilisateurs).
 */
export const register = async (req, res) => {
  try {
    const { nom, email, password } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email déjà utilisé' });
    const premier = (await User.countDocuments()) === 0;
    const role = premier ? (req.body.role || 'admin') : 'choriste';
    const user = await User.create({ nom, email, password, role });
    res.status(201).json({ token: signToken(user), user: profil(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).populate('choristeId', 'nom prenom genre pupitre sections apprentissage instrument fonction');
    if (!user) return res.status(400).json({ message: 'Email ou mot de passe incorrect' });
    const ok = await user.comparePassword(password);
    if (!ok) return res.status(400).json({ message: 'Email ou mot de passe incorrect' });
    if (user.actif === false) return res.status(403).json({ message: 'Ce compte est désactivé. Contactez l\'administrateur.' });
    res.json({ token: signToken(user), user: profil(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const me = async (req, res) => {
  const user = await User.findById(req.user.id)
    .select('-password')
    .populate('choristeId', 'nom prenom genre pupitre sections apprentissage instrument fonction');
  if (!user) return res.status(401).json({ message: 'Compte introuvable' });
  if (user.actif === false) return res.status(401).json({ message: 'Ce compte est désactivé' });
  res.json(profil(user)); // même forme qu'à la connexion, avec la fiche choriste détaillée
};
