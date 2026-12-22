import Message from '../models/Message.js';
import { peut } from '../config/permissions.js';

/**
 * Discussions de groupe.
 *  - « dirigeants » : salon des dirigeants ;
 *  - « chorale »    : discussion publique, ouverte à tous les membres.
 */
const canalDe = (req) => req.canal || 'dirigeants';

export const getAll = async (req, res) => {
  const filter = { canal: canalDe(req) };
  if (req.query.apres) filter.createdAt = { $gt: new Date(req.query.apres) };
  const messages = await Message.find(filter)
    .populate('auteur', 'nom role')
    .sort({ createdAt: -1 })
    .limit(300);
  res.json(messages.reverse());
};

export const create = async (req, res) => {
  const texte = String(req.body.texte || '').trim();
  if (!texte) return res.status(400).json({ message: 'Message vide' });
  if (texte.length > 2000) return res.status(400).json({ message: 'Message trop long (2 000 caractères au plus)' });
  const m = await Message.create({ canal: canalDe(req), auteur: req.user.id, texte, seance: req.body.seance || undefined });
  res.status(201).json(await m.populate('auteur', 'nom role'));
};

export const remove = async (req, res) => {
  const m = await Message.findOne({ _id: req.params.id, canal: canalDe(req) });
  if (!m) return res.status(404).json({ message: 'Message introuvable' });
  const auteur = String(m.auteur) === req.user.id;
  const moderateur = canalDe(req) === 'dirigeants' ? req.user.role === 'admin' : peut(req.user, 'chorale.moderer');
  if (!auteur && !moderateur) {
    return res.status(403).json({ message: 'Vous ne pouvez supprimer que vos propres messages' });
  }
  await m.deleteOne();
  res.json({ message: 'Message supprimé' });
};
