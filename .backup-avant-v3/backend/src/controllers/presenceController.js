import Presence from '../models/Presence.js';
import Choriste from '../models/Choriste.js';

export const getAll = async (req, res) => {
  const presences = await Presence.find()
    .populate('choristesPresents', 'nom prenom pupitre')
    .populate('choristesAbsents', 'nom prenom pupitre')
    .populate('choristesExcuses', 'nom prenom pupitre')
    .sort({ date: -1 });
  res.json(presences);
};

export const getOne = async (req, res) => {
  const p = await Presence.findById(req.params.id)
    .populate('choristesPresents')
    .populate('choristesAbsents')
    .populate('choristesExcuses');
  if (!p) return res.status(404).json({ message: 'Présence introuvable' });
  res.json(p);
};

export const create = async (req, res) => {
  const p = await Presence.create({ ...req.body, createdBy: req.user.id });
  res.status(201).json(p);
};

export const update = async (req, res) => {
  const p = await Presence.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(p);
};

export const remove = async (req, res) => {
  await Presence.findByIdAndDelete(req.params.id);
  res.json({ message: 'Présence supprimée' });
};

export const stats = async (req, res) => {
  const totalChoristes = await Choriste.countDocuments({ actif: true });
  const parPupitre = await Choriste.aggregate([
    { $match: { actif: true } },
    { $group: { _id: '$pupitre', count: { $sum: 1 } } }
  ]);
  const presences = await Presence.find();
  const totalPresents = presences.reduce((s, p) => s + p.choristesPresents.length, 0);
  const totalAppels = presences.reduce((s, p) => s + p.choristesPresents.length + p.choristesAbsents.length, 0);
  const tauxPresence = totalAppels ? Math.round((totalPresents / totalAppels) * 100) : 0;
  res.json({
    totalChoristes,
    totalPresences: presences.length,
    tauxPresence,
    parPupitre
  });
};