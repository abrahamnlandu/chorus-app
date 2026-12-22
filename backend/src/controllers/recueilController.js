import Recueil from '../models/Recueil.js';
import Chant from '../models/Chant.js';

export const getAll = async (_, res) => {
  const recueils = await Recueil.find().sort({ format: 1, nom: 1 }).lean();
  // Nombre de partitions rangées dans chaque recueil
  const compte = await Chant.aggregate([
    { $unwind: '$partitions' },
    { $match: { 'partitions.recueil': { $ne: null } } },
    { $group: { _id: '$partitions.recueil', n: { $sum: 1 } } }
  ]);
  const n = Object.fromEntries(compte.map((c) => [String(c._id), c.n]));
  res.json(recueils.map((r) => ({ ...r, partitions: n[String(r._id)] || 0 })));
};

const champs = ({ nom, format, description, emplacement, actif, chorale }) =>
  Object.fromEntries(Object.entries({ nom, format, description, emplacement, actif, chorale: chorale === undefined ? undefined : chorale === 'Instrumentale' ? 'Instrumentale' : 'Voix' }).filter(([, v]) => v !== undefined));

export const create = async (req, res) => {
  try {
    res.status(201).json(await Recueil.create(champs(req.body)));
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: 'Ce recueil existe déjà' });
    res.status(400).json({ message: err.message });
  }
};

export const update = async (req, res) => {
  try {
    const r = await Recueil.findByIdAndUpdate(req.params.id, champs(req.body), { new: true, runValidators: true });
    if (!r) return res.status(404).json({ message: 'Recueil introuvable' });
    res.json(r);
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: 'Ce recueil existe déjà' });
    res.status(400).json({ message: err.message });
  }
};

export const remove = async (req, res) => {
  const utilise = await Chant.exists({ 'partitions.recueil': req.params.id });
  if (utilise) return res.status(400).json({ message: 'Des partitions sont rangées dans ce recueil : déplacez-les ou archivez le recueil.' });
  await Recueil.findByIdAndDelete(req.params.id);
  res.json({ message: 'Recueil supprimé' });
};
