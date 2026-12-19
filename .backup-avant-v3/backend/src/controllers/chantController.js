import Chant from '../models/Chant.js';
import { supprimerFichier } from '../config/upload.js';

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
  const chant = await Chant.findById(req.params.id);
  chant?.partitions?.forEach((p) => supprimerFichier(p.url));
  await Chant.findByIdAndDelete(req.params.id);
  res.json({ message: 'Chant supprimé' });
};
// ---------- Partitions PDF ----------

export const ajouterPartition = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Ajoutez un fichier PDF' });
  const c = await Chant.findById(req.params.id);
  if (!c) { supprimerFichier(`/uploads/partitions/${req.file.filename}`); return res.status(404).json({ message: 'Chant introuvable' }); }
  c.partitions.push({
    titre: req.body.titre || req.file.originalname.replace(/\.pdf$/i, ''),
    url: `/uploads/partitions/${req.file.filename}`,
    filename: req.file.originalname,
    taille: req.file.size,
    pupitre: req.body.pupitre || 'Tous',
    ajoutePar: req.user.id
  });
  await c.save();
  res.status(201).json(c);
};

export const supprimerPartition = async (req, res) => {
  const c = await Chant.findById(req.params.id);
  if (!c) return res.status(404).json({ message: 'Chant introuvable' });
  const p = c.partitions.id(req.params.pid);
  if (!p) return res.status(404).json({ message: 'Partition introuvable' });
  supprimerFichier(p.url);
  p.deleteOne();
  await c.save();
  res.json(c);
};
