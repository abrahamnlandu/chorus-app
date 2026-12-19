import Choriste from '../models/Choriste.js';

export const getAll = async (req, res) => {
  const { pupitre, actif } = req.query;
  const filter = {};
  if (pupitre) filter.pupitre = pupitre;
  if (actif !== undefined) filter.actif = actif === 'true';
  const choristes = await Choriste.find(filter).sort({ nom: 1 });
  res.json(choristes);
};

export const getOne = async (req, res) => {
  const c = await Choriste.findById(req.params.id);
  if (!c) return res.status(404).json({ message: 'Choriste introuvable' });
  res.json(c);
};

export const create = async (req, res) => {
  const c = await Choriste.create(req.body);
  res.status(201).json(c);
};

export const update = async (req, res) => {
  const c = await Choriste.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(c);
};

export const remove = async (req, res) => {
  await Choriste.findByIdAndDelete(req.params.id);
  res.json({ message: 'Choriste supprimé' });
};