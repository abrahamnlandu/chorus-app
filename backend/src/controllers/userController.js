import User from '../models/User.js';
import { ROLES, SECTIONS, estDirigeant } from '../config/permissions.js';

const champs = 'nom email telephone role delegations chorales aussiDirigeant choristeId actif createdAt';

// Délégations possibles selon le compte
const DELEGATIONS_MEMBRE = ['presences', 'presences-instru'];      // choriste, gestionnaire des partitions
const DELEGATIONS_DIRIGEANT = ['planning-instru'];                 // dirigeant
const delegationsPermises = (u) => (estDirigeant(u) && u.role !== 'admin' ? DELEGATIONS_DIRIGEANT : ['partitions', 'choriste'].includes(u.role) ? DELEGATIONS_MEMBRE : []);
const lireChorales = (c) => (Array.isArray(c) ? SECTIONS.filter((x) => c.includes(x)) : undefined);

export const getAll = async (_, res) => {
  const users = await User.find().select(champs).populate('choristeId', 'nom prenom genre pupitre sections').sort({ nom: 1 });
  res.json(users);
};

// Annuaire de l'équipe d'encadrement (dirigeants, gestionnaires des partitions, chargés des présences)
export const equipe = async (_, res) => {
  const users = await User.find({
    actif: { $ne: false },
    $or: [{ role: { $in: ['admin', 'responsable', 'dirigeant', 'chef', 'partitions'] } }, { delegations: { $ne: [] } }]
  }).select('nom role telephone email delegations chorales aussiDirigeant').sort({ nom: 1 });
  res.json(users);
};

// Membres à qui le responsable peut confier une tâche (liste de présence)
export const membres = async (_, res) => {
  const users = await User.find({ actif: { $ne: false }, role: { $in: ['partitions', 'choriste'] } })
    .select('nom role telephone delegations chorales choristeId')
    .populate('choristeId', 'nom prenom genre pupitre sections apprentissage instrument')
    .sort({ nom: 1 });
  res.json(users);
};

/**
 * Membres que le dirigeant d'une séance peut désigner pour pointer ou publier les cantiques.
 * ?section=Voix|Instrumentale : seulement les membres de cette chorale (selon leur fiche).
 */
export const designables = async (req, res) => {
  const users = await User.find({ actif: { $ne: false }, role: { $in: ['partitions', 'choriste'] } })
    .select('nom role delegations chorales choristeId')
    .populate('choristeId', 'nom prenom genre pupitre sections apprentissage instrument')
    .sort({ nom: 1 });
  const section = SECTIONS.includes(req.query.section) ? req.query.section : null;
  const dans = (u) => {
    if (!section) return true;
    const f = u.choristeId;
    if (f) return (f.sections?.length ? f.sections : ['Voix']).includes(section);
    return u.role === 'partitions' && (u.chorales?.length ? u.chorales : ['Voix']).includes(section);
  };
  res.json(users.filter(dans));
};

export const delegations = async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) return res.status(404).json({ message: 'Compte introuvable' });
  const permises = delegationsPermises(u);
  if (!permises.length) return res.status(400).json({ message: 'Aucune tâche ne peut être confiée à ce compte' });
  u.delegations = [...new Set((req.body.delegations || []).filter((d) => permises.includes(d)))];
  await u.save();
  res.json(await User.findById(u._id).select(champs));
};

const verifierRole = (role) => {
  if (role !== undefined && !ROLES.includes(role)) throw new Error('Rôle inconnu');
};

export const create = async (req, res) => {
  try {
    const { nom, email, password, role, telephone, choristeId, delegations: d, aussiDirigeant, chorales } = req.body;
    verifierRole(role);
    if (!password || password.length < 6) return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 6 caractères' });
    if (await User.findOne({ email })) return res.status(400).json({ message: 'Cet email est déjà utilisé' });
    const u = await User.create({ nom, email, password, role, telephone, choristeId: choristeId || undefined, delegations: (d || []).filter((x) => delegationsPermises({ role }).includes(x)),
      chorales: role === 'partitions' ? lireChorales(chorales) || ['Voix'] : [],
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
    const { nom, email, password, role, telephone, choristeId, actif, delegations: d, aussiDirigeant, chorales } = req.body;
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
    if (chorales !== undefined) u.chorales = lireChorales(chorales) || [];
    if (u.role !== 'partitions') u.chorales = [];
    else if (!u.chorales.length) u.chorales = ['Voix'];
    u.delegations = (u.delegations || []).filter((x) => delegationsPermises(u).includes(x));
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
