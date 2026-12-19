import Chant from '../models/Chant.js';

export const getAll = async (req, res) => {
  const { categorie, actif } = req.query;
  const filter = {};
  if (categorie) filter.categorie = categorie;
  if (actif !== undefined) filter.actif = actif === 'true';
  const chants = await Chant.find(filter).sort({ titre: 1 });
  res.json(chants);
};

export const getOne = async (req, res) => {
  const c = await Chant.findById(req.params.id);
  if (!c) return res.status(404).json({ message: 'Chant introuvable' });
  res.json(c);
};

export const create = async (req, res) => {
  const c = await Chant.create(req.body);
  res.status(201).json(c);
};

export const update = async (req, res) => {
  const c = await Chant.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(c);
};

export const remove = async (req, res) => {
  await Chant.findByIdAndDelete(req.params.id);
  res.json({ message: 'Chant supprimé' });
};