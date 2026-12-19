import Message from '../models/Message.js';

export const getAll = async (req, res) => {
  const filter = { canal: 'dirigeants' };
  if (req.query.apres) filter.createdAt = { $gt: new Date(req.query.apres) };
  const messages = await Message.find(filter)
    .populate('auteur', 'nom role')
    .sort({ createdAt: -1 })
    .limit(200);
  res.json(messages.reverse());
};

export const create = async (req, res) => {
  const texte = String(req.body.texte || '').trim();
  if (!texte) return res.status(400).json({ message: 'Message vide' });
  const m = await Message.create({ auteur: req.user.id, texte, seance: req.body.seance || undefined });
  res.status(201).json(await m.populate('auteur', 'nom role'));
};

export const remove = async (req, res) => {
  const m = await Message.findById(req.params.id);
  if (!m) return res.status(404).json({ message: 'Message introuvable' });
  if (String(m.auteur) !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Vous ne pouvez supprimer que vos propres messages' });
  }
  await m.deleteOne();
  res.json({ message: 'Message supprimé' });
};
