import Devoir from '../models/Devoir.js';
import Soumission from '../models/Soumission.js';
import User from '../models/User.js';
import Choriste from '../models/Choriste.js';
import { isDirection } from '../middlewares/auth.js';
import { supprimerFichier } from '../config/upload.js';

const populateDevoir = (q) => q
  .populate('chant', 'titre numero partitions')
  .populate('audioReference', 'titre url')
  .populate('creePar', 'nom');

const populateSoumission = (q) => q
  .populate('choriste', 'nom prenom genre pupitre section')
  .populate('correction.corrigePar', 'nom');

/** Fiche choriste liée au compte connecté (rôle « choriste ») */
const monChoriste = async (userId) => {
  const u = await User.findById(userId);
  return u?.choristeId ? Choriste.findById(u.choristeId) : null;
};

const concerne = (devoir, choriste) => {
  if (!choriste) return false;
  const cibles = devoir.pupitres?.length ? devoir.pupitres : ['Tous'];
  if (cibles.includes('Tous')) return true;
  if (choriste.section === 'Instrumentale') return cibles.includes('Instruments');
  return cibles.includes(choriste.pupitre);
};

export const getAll = async (req, res) => {
  const devoirs = await populateDevoir(Devoir.find()).sort({ statut: -1, dateLimite: 1, createdAt: -1 });

  if (isDirection(req.user)) {
    const compte = await Soumission.aggregate([
      { $group: { _id: { devoir: '$devoir', statut: '$statut' }, n: { $sum: 1 } } }
    ]);
    const parDevoir = {};
    compte.forEach(({ _id, n }) => {
      parDevoir[_id.devoir] = parDevoir[_id.devoir] || { total: 0, 'À corriger': 0, 'Validé': 0, 'À reprendre': 0 };
      parDevoir[_id.devoir][_id.statut] = n;
      parDevoir[_id.devoir].total += n;
    });
    return res.json(devoirs.map((d) => ({ ...d.toObject(), compteur: parDevoir[d._id] || { total: 0, 'À corriger': 0, 'Validé': 0, 'À reprendre': 0 } })));
  }

  // Choriste : seulement les devoirs de son pupitre, avec sa propre soumission
  const choriste = await monChoriste(req.user.id);
  const visibles = devoirs.filter((d) => concerne(d, choriste));
  const miennes = choriste ? await Soumission.find({ choriste: choriste._id }) : [];
  res.json(visibles.map((d) => ({
    ...d.toObject(),
    maSoumission: miennes.find((s) => String(s.devoir) === String(d._id)) || null
  })));
};

export const getOne = async (req, res) => {
  const d = await populateDevoir(Devoir.findById(req.params.id));
  if (!d) return res.status(404).json({ message: 'Devoir introuvable' });
  if (isDirection(req.user)) {
    const soumissions = await populateSoumission(Soumission.find({ devoir: d._id })).sort({ updatedAt: -1 });
    return res.json({ ...d.toObject(), soumissions });
  }
  const choriste = await monChoriste(req.user.id);
  const maSoumission = choriste
    ? await populateSoumission(Soumission.findOne({ devoir: d._id, choriste: choriste._id }))
    : null;
  res.json({ ...d.toObject(), maSoumission, ficheLiee: !!choriste });
};

export const create = async (req, res) => {
  try {
    const d = await Devoir.create({ ...req.body, chant: req.body.chant || undefined, audioReference: req.body.audioReference || undefined, creePar: req.user.id });
    res.status(201).json(d);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const update = async (req, res) => {
  const data = { ...req.body };
  if (data.chant === '') data.chant = null;
  if (data.audioReference === '') data.audioReference = null;
  const d = await Devoir.findByIdAndUpdate(req.params.id, data, { new: true });
  res.json(d);
};

export const remove = async (req, res) => {
  const soumissions = await Soumission.find({ devoir: req.params.id });
  soumissions.forEach((s) => supprimerFichier(s.audioUrl));
  await Soumission.deleteMany({ devoir: req.params.id });
  await Devoir.findByIdAndDelete(req.params.id);
  res.json({ message: 'Devoir supprimé' });
};

// Envoi (ou renvoi) de l'audio d'un choriste
export const soumettre = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Ajoutez un fichier audio (mp3, m4a, wav, ogg…)' });
    const devoir = await Devoir.findById(req.params.id);
    if (!devoir) { supprimerFichier(`/uploads/devoirs/${req.file.filename}`); return res.status(404).json({ message: 'Devoir introuvable' }); }

    let choristeId;
    if (isDirection(req.user)) {
      choristeId = req.body.choriste; // le dirigeant dépose pour un choriste
    } else {
      if (devoir.statut === 'Clôturé') { supprimerFichier(`/uploads/devoirs/${req.file.filename}`); return res.status(400).json({ message: 'Ce devoir est clôturé' }); }
      const c = await monChoriste(req.user.id);
      choristeId = c?._id;
    }
    if (!choristeId) {
      supprimerFichier(`/uploads/devoirs/${req.file.filename}`);
      return res.status(400).json({ message: 'Votre compte n\'est lié à aucune fiche choriste. Contactez l\'administrateur.' });
    }

    const fichier = {
      audioUrl: `/uploads/devoirs/${req.file.filename}`,
      filename: req.file.originalname,
      taille: req.file.size,
      message: req.body.message,
      envoyePar: req.user.id
    };
    let s = await Soumission.findOne({ devoir: devoir._id, choriste: choristeId });
    if (s) {
      supprimerFichier(s.audioUrl);
      Object.assign(s, fichier, { statut: 'À corriger', versions: (s.versions || 1) + 1 });
      await s.save();
    } else {
      s = await Soumission.create({ ...fichier, devoir: devoir._id, choriste: choristeId });
    }
    res.status(201).json(await populateSoumission(Soumission.findById(s._id)));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const corriger = async (req, res) => {
  const { statut, commentaire, note } = req.body;
  const s = await Soumission.findById(req.params.sid);
  if (!s) return res.status(404).json({ message: 'Soumission introuvable' });
  s.statut = statut;
  s.correction = {
    commentaire,
    note: note === '' || note === undefined || note === null ? undefined : Number(note),
    corrigePar: req.user.id,
    corrigeLe: new Date()
  };
  await s.save();
  res.json(await populateSoumission(Soumission.findById(s._id)));
};

export const supprimerSoumission = async (req, res) => {
  const s = await Soumission.findById(req.params.sid);
  if (!s) return res.status(404).json({ message: 'Soumission introuvable' });
  supprimerFichier(s.audioUrl);
  await s.deleteOne();
  res.json({ message: 'Soumission supprimée' });
};
