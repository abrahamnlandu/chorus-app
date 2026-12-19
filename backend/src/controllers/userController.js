import User from '../models/User.js';
import { ROLES, DELEGATIONS } from '../config/permissions.js';

const champs = 'nom email telephone role delegations aussiDirigeant choristeId actif createdAt';

export const getAll = async (_, res) => {
  const users = await User.find().select(champs).populate('choristeId', 'nom prenom genre pupitre sections').sort({ nom: 1 });
  res.json(users);
};

// Annuaire de l'équipe d'encadrement (dirigeants, gestionnaires des partitions, chargés des présences)
export const equipe = async (_, res) => {
  const users = await User.find({
    actif: { $ne: false },
    $or: [{ role: { $in: ['admin', 'responsable', 'dirigeant', 'chef', 'partitions'] } }, { delegations: { $ne: [] } }]
  }).select('nom role telephone email delegations aussiDirigeant').sort({ nom: 1 });
  res.json(users);
};

// Membres à qui le responsable peut confier une tâche (liste de présence)
export const membres = async (_, res) => {
  const users = await User.find({ actif: { $ne: false }, role: { $in: ['partitions', 'choriste'] } })
    .select('nom role telephone delegations choristeId')
    .populate('choristeId', 'nom prenom genre pupitre sections')
    .sort({ nom: 1 });
  res.json(users);
};

export const delegations = async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) return res.status(404).json({ message: 'Compte introuvable' });
  if (!['partitions', 'choriste'].includes(u.role)) {
    return res.status(400).json({ message: 'Les dirigeants font déjà la liste de présence' });
  }
  u.delegations = (req.body.delegations || []).filter((d) => DELEGATIONS.includes(d));
  await u.save();
  res.json(await User.findById(u._id).select(champs));
};

const verifierRole = (role) => {
  if (role !== undefined && !ROLES.includes(role)) throw new Error('Rôle inconnu');
};

export const create = async (req, res) => {
  try {
    const { nom, email, password, role, telephone, choristeId, delegations: d, aussiDirigeant } = req.body;
    verifierRole(role);
    if (!password || password.length < 6) return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 6 caractères' });
    if (await User.findOne({ email })) return res.status(400).json({ message: 'Cet email est déjà utilisé' });
    const u = await User.create({ nom, email, password, role, telephone, choristeId: choristeId || undefined, delegations: d || [],
      aussiDirigeant: role === 'admin' && !!aussiDirigeant });
    res.status(201).json(await User.findById(u._id).select(champs));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const update = async (req, res) => {
  try {
    const u = await User.findById(req.params.id);
    if (!u) return res.status(404).json({ message: 'Utilisateur introuvable' });
    const { nom, email, password, role, telephone, choristeId, actif, delegations: d, aussiDirigeant } = req.body;
    verifierRole(role);
    if (req.params.id === req.user.id && role && role !== 'admin') {
      return res.status(400).json({ message: 'Vous ne pouvez pas retirer votre propre rôle d\'administrateur' });
    }
    if (req.params.id === req.user.id && actif === false) {
      return res.status(400).json({ message: 'Vous ne pouvez pas désactiver votre propre compte' });
    }
    Object.assign(u, {
      ...(nom !== undefined && { nom }),
      ...(email !== undefined && { email }),
      ...(role !== undefined && { role }),
      ...(telephone !== undefined && { telephone }),
      ...(actif !== undefined && { actif }),
      ...(d !== undefined && { delegations: d }),
      ...(choristeId !== undefined && { choristeId: choristeId || null })
    });
    // « Dirige aussi la chorale » n'a de sens que pour un administrateur
    if (aussiDirigeant !== undefined) u.aussiDirigeant = !!aussiDirigeant;
    if (u.role !== 'admin') u.aussiDirigeant = false;
    if (password) {
      if (password.length < 6) return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 6 caractères' });
      u.password = password;
    }
    await u.save();
    res.json(await User.findById(u._id).select(champs));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const remove = async (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ message: 'Vous ne pouvez pas supprimer votre propre compte' });
  await User.findByIdAndDelete(req.params.id);
  res.json({ message: 'Compte supprimé' });
};
