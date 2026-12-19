import Choriste from '../models/Choriste.js';

export const getAll = async (req, res) => {
  const { pupitre, actif, section } = req.query;
  const filter = {};
  if (pupitre) filter.pupitre = pupitre;
  if (section) filter.section = section;
  if (actif !== undefined) filter.actif = actif === 'true';
  const choristes = await Choriste.find(filter).sort({ nom: 1 });
  res.json(choristes);
};

export const getOne = async (req, res) => {
  const c = await Choriste.findById(req.params.id);
  if (!c) return res.status(404).json({ message: 'Choriste introuvable' });
  res.json(c);
};

// Un instrumentiste n'a pas forcément de pupitre : on retire la valeur vide
const nettoyer = (body) => {
  const data = { ...body };
  delete data._id;
  if (!data.pupitre) delete data.pupitre;
  return data;
};

export const create = async (req, res) => {
  try {
    const c = await Choriste.create(nettoyer(req.body));
    res.status(201).json(c);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const update = async (req, res) => {
  try {
    const data = nettoyer(req.body);
    const unset = req.body.pupitre ? {} : { $unset: { pupitre: 1 } };
    const c = await Choriste.findByIdAndUpdate(req.params.id, { ...data, ...unset }, { new: true });
    res.json(c);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const remove = async (req, res) => {
  await Choriste.findByIdAndDelete(req.params.id);
  res.json({ message: 'Choriste supprimé' });
};
