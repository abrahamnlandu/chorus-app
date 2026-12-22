import Evenement from '../models/Evenement.js';
import { SECTIONS, concerneSection } from '../config/permissions.js';

// Chacun voit les événements de sa (ses) chorale(s) et ceux de toute la chorale
const visibles = (user) => ({ section: { $in: [...(user.choralesConcernees || SECTIONS), 'Toute la chorale', null] } });

export const getAll = async (req, res) => {
  const events = await Evenement.find(visibles(req.user))
    .populate('chantsPrevus', 'titre tonalite')
    .populate('responsable', 'nom prenom')
    .sort({ date: -1 });
  res.json(events);
};

export const getOne = async (req, res) => {
  const e = await Evenement.findById(req.params.id)
    .populate('chantsPrevus')
    .populate('responsable');
  if (!e || !concerneSection(req.user.choralesConcernees || SECTIONS, e.section)) return res.status(404).json({ message: 'Événement introuvable' });
  res.json(e);
};

export const create = async (req, res) => {
  const e = await Evenement.create(req.body);
  res.status(201).json(e);
};

export const update = async (req, res) => {
  const e = await Evenement.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(e);
};

export const remove = async (req, res) => {
  await Evenement.findByIdAndDelete(req.params.id);
  res.json({ message: 'Événement supprimé' });
};