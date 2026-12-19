import User from '../models/User.js';

const champs = 'nom email telephone role choristeId actif createdAt';

export const getAll = async (_, res) => {
  const users = await User.find().select(champs).populate('choristeId', 'nom prenom genre pupitre section').sort({ nom: 1 });
  res.json(users);
};

// Annuaire de l'équipe d'encadrement (dirigeants, gestionnaires des partitions)
export const equipe = async (_, res) => {
  const users = await User.find({ role: { $in: ['admin', 'dirigeant', 'chef', 'partitions'] }, actif: { $ne: false } })
    .select('nom role telephone email').sort({ nom: 1 });
  res.json(users);
};

export const create = async (req, res) => {
  try {
    const { nom, email, password, role, telephone, choristeId } = req.body;
    if (!password || password.length < 6) return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 6 caractères' });
    if (await User.findOne({ email })) return res.status(400).json({ message: 'Cet email est déjà utilisé' });
    const u = await User.create({ nom, email, password, role, telephone, choristeId: choristeId || undefined });
    res.status(201).json(await User.findById(u._id).select(champs));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const update = async (req, res) => {
  try {
    const u = await User.findById(req.params.id);
    if (!u) return res.status(404).json({ message: 'Utilisateur introuvable' });
    const { nom, email, password, role, telephone, choristeId, actif } = req.body;
    if (req.params.id === req.user.id && role && role !== 'admin') {
      return res.status(400).json({ message: 'Vous ne pouvez pas retirer votre propre rôle d\'administrateur' });
    }
    Object.assign(u, {
      ...(nom !== undefined && { nom }),
      ...(email !== undefined && { email }),
      ...(role !== undefined && { role }),
      ...(telephone !== undefined && { telephone }),
      ...(actif !== undefined && { actif }),
      ...(choristeId !== undefined && { choristeId: choristeId || null })
    });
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
