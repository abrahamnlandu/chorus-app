import mongoose from 'mongoose';
import MessagePrive from '../models/MessagePrive.js';
import User from '../models/User.js';
import Seance from '../models/Seance.js';
import { estDirigeant, SECTIONS } from '../config/permissions.js';

/**
 * Messagerie privée.
 *
 * Qui peut écrire à qui :
 *  - un dirigeant (et l'administrateur) écrit à n'importe quel membre actif ;
 *  - un choriste écrit au dirigeant responsable, au dirigeant programmé pour une
 *    répétition ou un culte proche (3 jours avant à 14 jours après), et répond
 *    à toute personne qui lui a écrit.
 */
const JOURS_AVANT = 3;
const JOURS_APRES = 14;

const aujourdhui = () => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };
const plusJours = (d, n) => { const x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x; };
const ecritATous = (u) => u.role === 'admin' || estDirigeant(u);
const CHAMPS_USER = 'nom role telephone aussiDirigeant choristeId';

/** Séances proches de la (des) chorale(s) du membre, et leurs dirigeants */
const seancesProches = (user) => Seance.find({
  date: { $gte: plusJours(aujourdhui(), -JOURS_AVANT), $lte: plusJours(aujourdhui(), JOURS_APRES) },
  statut: { $ne: 'Annulée' },
  section: { $in: [...(user.choralesConcernees || SECTIONS), 'Toute la chorale'] },
  $or: [{ dirigeant: { $ne: null } }, { 'codirigeants.0': { $exists: true } }]
}).select('date type titre heure section dirigeant codirigeants').sort({ date: 1, type: -1 });

async function peutEcrire(moi, autre) {
  if (!autre || autre.actif === false || String(autre._id) === moi.id) return false;
  if (ecritATous(moi)) return true;
  if (autre.role === 'responsable') return true;
  const [programme, aEcrit] = await Promise.all([
    Seance.exists({
      $or: [{ dirigeant: autre._id }, { 'codirigeants.user': autre._id }], statut: { $ne: 'Annulée' },
      date: { $gte: plusJours(aujourdhui(), -JOURS_AVANT), $lte: plusJours(aujourdhui(), JOURS_APRES) }
    }),
    MessagePrive.exists({ de: autre._id, a: moi.id })
  ]);
  return !!(programme || aEcrit);
}

/** Mes conversations : dernier message et nombre de messages non lus pour chacune */
export const conversations = async (req, res) => {
  const moi = new mongoose.Types.ObjectId(req.user.id);
  const fils = await MessagePrive.aggregate([
    { $match: { $or: [{ de: moi }, { a: moi }] } },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: { $cond: [{ $eq: ['$de', moi] }, '$a', '$de'] },
        dernier: { $first: '$$ROOT' },
        nonLus: { $sum: { $cond: [{ $and: [{ $eq: ['$a', moi] }, { $eq: ['$lu', false] }] }, 1, 0] } }
      }
    },
    { $sort: { 'dernier.createdAt': -1 } }
  ]);
  const users = await User.find({ _id: { $in: fils.map((f) => f._id) } }).select(CHAMPS_USER).lean();
  res.json(fils.map((f) => ({
    avec: users.find((u) => String(u._id) === String(f._id)) || { _id: f._id, nom: 'Compte supprimé' },
    dernier: { texte: f.dernier.texte, createdAt: f.dernier.createdAt, deMoi: String(f.dernier.de) === req.user.id },
    nonLus: f.nonLus
  })));
};

/** Personnes à qui je peux écrire, avec la raison (responsable, séance programmée…) */
export const contacts = async (req, res) => {
  const [responsables, seances] = await Promise.all([
    User.find({ role: 'responsable', actif: { $ne: false }, _id: { $ne: req.user.id } }).select(CHAMPS_USER).sort({ nom: 1 }),
    seancesProches(req.user).populate('dirigeant', CHAMPS_USER).populate('codirigeants.user', CHAMPS_USER)
  ]);
  const programmes = seances.flatMap((s) => [s.dirigeant, ...(s.codirigeants || []).map((c) => c.user)]
    .filter((d) => d && String(d._id) !== req.user.id)
    .map((d) => ({ seance: { _id: s._id, date: s.date, type: s.type, titre: s.titre, heure: s.heure, section: s.section }, dirigeant: d })));
  const out = { responsables, programmes };
  if (ecritATous(req.user)) {
    out.membres = await User.find({ actif: { $ne: false }, _id: { $ne: req.user.id } })
      .select(CHAMPS_USER).populate('choristeId', 'nom prenom genre pupitre').sort({ nom: 1 });
  }
  res.json(out);
};

/** Fil de discussion avec une personne ; les messages reçus passent en « lu » */
export const fil = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.userId)) return res.status(404).json({ message: 'Membre introuvable' });
  const autre = await User.findById(req.params.userId).select(`${CHAMPS_USER} actif`);
  if (!autre) return res.status(404).json({ message: 'Membre introuvable' });
  const filtre = { $or: [{ de: req.user.id, a: autre._id }, { de: autre._id, a: req.user.id }] };
  if (req.query.apres) filtre.createdAt = { $gt: new Date(req.query.apres) };
  const messages = await MessagePrive.find(filtre)
    .populate('seance', 'date type titre')
    .sort({ createdAt: -1 }).limit(300);
  await MessagePrive.updateMany({ de: autre._id, a: req.user.id, lu: false }, { lu: true });
  res.json({ avec: autre, peutEcrire: await peutEcrire(req.user, autre), messages: messages.reverse() });
};

export const envoyer = async (req, res) => {
  const texte = String(req.body.texte || '').trim();
  if (!texte) return res.status(400).json({ message: 'Message vide' });
  if (texte.length > 4000) return res.status(400).json({ message: 'Message trop long (4 000 caractères au plus)' });
  if (!mongoose.isValidObjectId(req.params.userId)) return res.status(404).json({ message: 'Membre introuvable' });
  const autre = await User.findById(req.params.userId).select('nom role actif');
  if (!(await peutEcrire(req.user, autre))) {
    return res.status(403).json({ message: 'Vous pouvez écrire au dirigeant responsable et au dirigeant programmé pour une séance proche.' });
  }
  let seance;
  if (req.body.seance && mongoose.isValidObjectId(req.body.seance)) seance = (await Seance.exists({ _id: req.body.seance }))?._id;
  const m = await MessagePrive.create({ de: req.user.id, a: autre._id, texte, seance });
  res.status(201).json(await m.populate('seance', 'date type titre'));
};

export const supprimer = async (req, res) => {
  const m = await MessagePrive.findById(req.params.id);
  if (!m) return res.status(404).json({ message: 'Message introuvable' });
  if (String(m.de) !== req.user.id) return res.status(403).json({ message: 'Vous ne pouvez supprimer que vos propres messages' });
  await m.deleteOne();
  res.json({ message: 'Message supprimé' });
};
