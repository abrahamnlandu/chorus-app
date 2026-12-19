import Presence from '../models/Presence.js';
import Choriste from '../models/Choriste.js';
import User from '../models/User.js';
import Seance from '../models/Seance.js';
import { FILTRE_DIRIGEANTS } from '../config/permissions.js';

const CHAMPS_CHORISTE = 'nom prenom genre pupitre sections instrument';
const jourUTC = (s) => new Date(`${String(s).slice(0, 10)}T00:00:00.000Z`);

const populate = (q, complet = false) => q
  .populate('choristesPresents', complet ? undefined : CHAMPS_CHORISTE)
  .populate('choristesRetard', complet ? undefined : CHAMPS_CHORISTE)
  .populate('choristesAbsents', complet ? undefined : CHAMPS_CHORISTE)
  .populate('choristesExcuses', complet ? undefined : CHAMPS_CHORISTE)
  .populate('dirigeant', 'nom role')
  .populate('createdBy', 'nom')
  .populate('modifiePar', 'nom');

export const getAll = async (req, res) => {
  const presences = await populate(Presence.find()).sort({ date: -1, createdAt: -1 });
  res.json(presences);
};

export const getOne = async (req, res) => {
  const p = await populate(Presence.findById(req.params.id), true);
  if (!p) return res.status(404).json({ message: 'Présence introuvable' });
  res.json(p);
};

/** Nettoie et vérifie les données envoyées par le formulaire de pointage */
async function preparer(body) {
  const data = {};
  ['type', 'section', 'titre', 'observations', 'dirigeantExterne',
    'choristesPresents', 'choristesRetard', 'choristesAbsents', 'choristesExcuses'].forEach((k) => { if (k in body) data[k] = body[k]; });
  if (body.date) data.date = jourUTC(body.date);
  if ('seance' in body) data.seance = body.seance || null;
  if ('dirigeant' in body) {
    if (body.dirigeant) {
      const d = await User.findOne({ ...FILTRE_DIRIGEANTS, _id: body.dirigeant });
      if (!d) throw new Error('Le dirigeant choisi n\'est pas un dirigeant');
      data.dirigeant = d._id;
      data.dirigeantExterne = '';
    } else data.dirigeant = null;
  }
  // Un retardataire est aussi compté présent
  if (data.choristesRetard) {
    const presents = new Set((data.choristesPresents || []).map(String));
    data.choristesRetard.forEach((id) => presents.add(String(id)));
    data.choristesPresents = [...presents];
  }
  return data;
}

export const create = async (req, res) => {
  try {
    const data = await preparer(req.body);
    // Rattache automatiquement la liste à la séance du planning (même jour, même type)
    if (!data.seance && ['Culte', 'Répétition'].includes(data.type)) {
      const s = await Seance.findOne({ date: data.date, type: data.type, statut: { $ne: 'Annulée' } });
      if (s && !(await Presence.exists({ seance: s._id }))) data.seance = s._id;
    }
    // Sans précision, le dirigeant est celui prévu au planning
    if (data.seance && !data.dirigeant && !data.dirigeantExterne) {
      const s = await Seance.findById(data.seance).select('dirigeant');
      if (s?.dirigeant) data.dirigeant = s.dirigeant;
    }
    if (data.seance && await Presence.exists({ seance: data.seance })) {
      return res.status(400).json({ message: 'La liste de présence de cette séance existe déjà : ouvrez-la pour la modifier.' });
    }
    const p = await Presence.create({ ...data, createdBy: req.user.id });
    res.status(201).json(p);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const update = async (req, res) => {
  try {
    const p = await Presence.findById(req.params.id);
    if (!p) return res.status(404).json({ message: 'Présence introuvable' });
    Object.assign(p, await preparer(req.body), { modifiePar: req.user.id });
    await p.save();
    res.json(await populate(Presence.findById(p._id)));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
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
  const totalAppels = presences.reduce((s, p) => s + p.choristesPresents.length + p.choristesAbsents.length, 0); // les absences excusées ne pénalisent pas le taux
  const tauxPresence = totalAppels ? Math.round((totalPresents / totalAppels) * 100) : 0;
  res.json({ totalChoristes, totalPresences: presences.length, tauxPresence, parPupitre });
};
