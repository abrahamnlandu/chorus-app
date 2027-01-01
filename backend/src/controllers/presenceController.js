import Presence from '../models/Presence.js';
import Choriste from '../models/Choriste.js';
import User from '../models/User.js';
import Seance from '../models/Seance.js';
import { FILTRE_DIRIGEANTS, SECTIONS, peut, sectionsPointage } from '../config/permissions.js';

const CHAMPS_CHORISTE = 'nom prenom genre pupitre sections apprentissage instrument fonction';
const jourUTC = (s) => new Date(`${String(s).slice(0, 10)}T00:00:00.000Z`);
const idDe = (v) => String(v?._id || v || '');

const populate = (q, complet = false) => q
  .populate('choristesPresents', complet ? undefined : CHAMPS_CHORISTE)
  .populate('choristesRetard', complet ? undefined : CHAMPS_CHORISTE)
  .populate('choristesAbsents', complet ? undefined : CHAMPS_CHORISTE)
  .populate('choristesExcuses', complet ? undefined : CHAMPS_CHORISTE)
  .populate('dirigeants', 'nom role')
  .populate('createdBy', 'nom')
  .populate('modifiePar', 'nom');

/**
 * Qui peut pointer quelle liste :
 *  - les dirigeants : toutes ;
 *  - un délégué : la chorale qui lui est confiée (voix ou instrumentale) ;
 *  - le pointeur désigné d'une séance : la liste de cette séance.
 */
const sectionsDe = (section) => (section === 'Toute la chorale' ? SECTIONS : [section || 'Voix']);
const couvre = (permises, section) => sectionsDe(section).every((x) => permises.includes(x));

async function droitPointage(user, section, seanceId) {
  if (peut(user, 'presences.pointer') && couvre(sectionsPointage(user), section)) return true;
  if (!seanceId) return false;
  const s = await Seance.findById(seanceId).select('pointeur');
  return idDe(s?.pointeur) === user.id;
}

/** Filtre des listes visibles : dirigeants toutes ; délégués leur chorale ; sinon celles qu'on a faites */
function filtreVisibles(user) {
  if (!peut(user, 'presences.voir')) return { createdBy: user.id };
  const permises = sectionsPointage(user);
  if (permises.length === SECTIONS.length) return {};
  return { $or: [{ section: { $in: permises } }, { createdBy: user.id }] };
}

export const getAll = async (req, res) => {
  const filtre = filtreVisibles(req.user);
  if (SECTIONS.includes(req.query.chorale)) Object.assign(filtre, { section: req.query.chorale });
  const presences = await populate(Presence.find(filtre)).sort({ date: -1, createdAt: -1 });
  res.json(presences);
};

export const getOne = async (req, res) => {
  const p = await populate(Presence.findOne({ _id: req.params.id, ...filtreVisibles(req.user) }), true);
  if (!p) return res.status(404).json({ message: 'Liste de présence introuvable' });
  res.json(p);
};

/** Nettoie et vérifie les données envoyées par le formulaire de pointage */
async function preparer(body) {
  const data = {};
  ['type', 'titre', 'observations',
    'choristesPresents', 'choristesRetard', 'choristesAbsents', 'choristesExcuses'].forEach((k) => { if (k in body) data[k] = body[k]; });
  if ('section' in body) data.section = ['Toute la chorale', ...SECTIONS].includes(body.section) ? body.section : 'Voix';
  if (body.date) data.date = jourUTC(body.date);
  if ('seance' in body) data.seance = body.seance || null;
  if ('apprenants' in body) data.apprenants = !!body.apprenants;
  if ('dirigeants' in body) {
    const ids = [...new Set((body.dirigeants || []).filter(Boolean).map(String))];
    const valides = ids.length ? await User.find({ ...FILTRE_DIRIGEANTS, _id: { $in: ids } }).select('_id') : [];
    if (valides.length !== ids.length) throw new Error('Un des dirigeants choisis n\'est pas un dirigeant');
    data.dirigeants = valides.map((u) => u._id);
  }
  if ('dirigeantsExternes' in body) {
    data.dirigeantsExternes = [...new Set((body.dirigeantsExternes || []).map((x) => String(x || '').trim()).filter(Boolean))];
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
    // Rattache automatiquement la liste à la séance du planning (même jour, même type, même chorale)
    if (!data.seance && ['Culte', 'Répétition'].includes(data.type)) {
      const s = await Seance.findOne({ date: data.date, type: data.type, section: data.section || 'Voix', statut: { $ne: 'Annulée' } });
      if (s && !(await Presence.exists({ seance: s._id }))) data.seance = s._id;
    }
    let seance = null;
    if (data.seance) {
      seance = await Seance.findById(data.seance).select('section dirigeant codirigeants');
      if (seance && !data.section) data.section = seance.section;
    }
    if (!(await droitPointage(req.user, data.section || 'Voix', data.seance))) {
      return res.status(403).json({ message: 'Vous ne faites pas la liste de présence de cette chorale' });
    }
    // Sans précision, les dirigeants sont ceux prévus au planning
    if (seance && !data.dirigeants?.length && !data.dirigeantsExternes?.length) {
      data.dirigeants = [seance.dirigeant, ...(seance.codirigeants || []).map((c) => c.user)].filter(Boolean);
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
    if (!p) return res.status(404).json({ message: 'Liste de présence introuvable' });
    const data = await preparer(req.body);
    const autorise = idDe(p.createdBy) === req.user.id
      || await droitPointage(req.user, p.section, p.seance);
    if (!autorise || (data.section && data.section !== p.section && !(await droitPointage(req.user, data.section)))) {
      return res.status(403).json({ message: 'Vous ne faites pas la liste de présence de cette chorale' });
    }
    Object.assign(p, data, { modifiePar: req.user.id });
    await p.save();
    res.json(await populate(Presence.findById(p._id)));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const remove = async (req, res) => {
  await Presence.findByIdAndDelete(req.params.id);
  res.json({ message: 'Liste de présence supprimée' });
};

export const stats = async (req, res) => {
  const totalChoristes = await Choriste.countDocuments({ actif: true });
  const parPupitre = await Choriste.aggregate([
    { $match: { actif: true } },
    { $group: { _id: '$pupitre', count: { $sum: 1 } } }
  ]);
  const presences = await Presence.find(filtreVisibles(req.user));
  const totalPresents = presences.reduce((s, p) => s + p.choristesPresents.length, 0);
  const totalAppels = presences.reduce((s, p) => s + p.choristesPresents.length + p.choristesAbsents.length, 0); // les absences excusées ne pénalisent pas le taux
  const tauxPresence = totalAppels ? Math.round((totalPresents / totalAppels) * 100) : 0;
  res.json({ totalChoristes, totalPresences: presences.length, tauxPresence, parPupitre });
};
