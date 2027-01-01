import Devoir from '../models/Devoir.js';
import Soumission from '../models/Soumission.js';
import User from '../models/User.js';
import Choriste from '../models/Choriste.js';
import { peut, FILTRE_DIRIGEANTS, normaliserRole } from '../config/permissions.js';
import { supprimerFichier } from '../config/upload.js';

const populateDevoir = (q) => q
  .populate('chant', 'titre numero partitions')
  .populate('audioReference', 'titre url')
  .populate('choristes', 'nom prenom genre pupitre sections apprentissage instrument')
  .populate('creePar', 'nom');

const populateSoumission = (q) => q
  .populate('choriste', 'nom prenom genre pupitre sections apprentissage instrument')
  .populate('destinataire.user', 'nom')
  .populate('correction.corrigePar', 'nom');

const estCorrecteur = (user) => peut(user, 'devoirs.donner');
const idDe = (x) => String(x?._id || x || '');

/** Fiche choriste liée au compte connecté */
const monChoriste = (user) => (user.choristeId ? Choriste.findById(user.choristeId) : null);

/** Le devoir s'adresse-t-il à ce choriste ? */
export const concerne = (devoir, choriste) => {
  if (!choriste) return false;
  if (devoir.cible === 'Individuel') return (devoir.choristes || []).some((c) => idDe(c) === String(choriste._id));
  const cibles = devoir.pupitres?.length ? devoir.pupitres : ['Tous'];
  if (cibles.includes('Tous')) return true;
  const sections = choriste.sections?.length ? choriste.sections : ['Voix'];
  if (sections.includes('Instrumentale') && cibles.includes('Instruments')) return true;
  return sections.includes('Voix') && cibles.includes(choriste.pupitre);
};

/**
 * Un dirigeant voit-il ce rendu ? Les réponses privées ne sont visibles
 * que du dirigeant choisi par le choriste (et de celui qui a déposé l'audio).
 */
const voitSoumission = (s, devoir, user) => {
  // Le dirigeant responsable (et l'administrateur) voit tous les rendus, y compris privés
  if (['responsable', 'admin'].includes(user.role)) return true;
  const mode = s.destinataire?.mode || 'tous';
  if (idDe(s.envoyePar) === user.id && normaliserRole(user.role) !== 'choriste') return true;
  if (mode === 'tous') return true;
  if (mode === 'auteur') return idDe(devoir.creePar) === user.id;
  return idDe(s.destinataire?.user) === user.id;
};

const peutModifierDevoir = (devoir, user) =>
  idDe(devoir.creePar) === user.id || ['admin', 'responsable'].includes(user.role);

const COMPTEUR_VIDE = () => ({ total: 0, 'À corriger': 0, 'Validé': 0, 'À reprendre': 0, prives: 0 });

export const getAll = async (req, res) => {
  const devoirs = await populateDevoir(Devoir.find()).sort({ statut: -1, dateLimite: 1, createdAt: -1 });

  if (estCorrecteur(req.user)) {
    const soumissions = await Soumission.find().select('devoir statut destinataire envoyePar').lean();
    const parDevoir = {};
    devoirs.forEach((d) => { parDevoir[d._id] = COMPTEUR_VIDE(); });
    const index = Object.fromEntries(devoirs.map((d) => [String(d._id), d]));
    soumissions.forEach((s) => {
      const d = index[String(s.devoir)];
      if (!d) return;
      const c = parDevoir[d._id];
      if (voitSoumission(s, d, req.user)) { c[s.statut]++; c.total++; } else c.prives++;
    });
    return res.json(devoirs.map((d) => ({ ...d.toObject(), compteur: parDevoir[d._id] })));
  }

  // Choriste : seulement les devoirs qui le concernent, avec son propre rendu
  const choriste = await monChoriste(req.user);
  const visibles = devoirs.filter((d) => concerne(d, choriste));
  const miennes = choriste ? await populateSoumission(Soumission.find({ choriste: choriste._id })) : [];
  res.json(visibles.map((d) => ({
    ...d.toObject(),
    choristes: undefined, // la liste des autres destinataires n'est pas communiquée
    maSoumission: miennes.find((s) => String(s.devoir) === String(d._id)) || null
  })));
};

export const getOne = async (req, res) => {
  const d = await populateDevoir(Devoir.findById(req.params.id));
  if (!d) return res.status(404).json({ message: 'Devoir introuvable' });

  if (estCorrecteur(req.user)) {
    const toutes = await populateSoumission(Soumission.find({ devoir: d._id })).sort({ updatedAt: -1 });
    const soumissions = toutes.filter((s) => voitSoumission(s, d, req.user));
    // Rendus adressés en privé à un autre dirigeant : on indique seulement qu'ils existent
    const rendusPrives = toutes.filter((s) => !voitSoumission(s, d, req.user)).map((s) => idDe(s.choriste));
    return res.json({ ...d.toObject(), soumissions, rendusPrives, modifiable: peutModifierDevoir(d, req.user) });
  }

  const choriste = await monChoriste(req.user);
  if (choriste && !concerne(d, choriste)) return res.status(403).json({ message: 'Ce devoir ne vous est pas adressé' });
  const maSoumission = choriste
    ? await populateSoumission(Soumission.findOne({ devoir: d._id, choriste: choriste._id }))
    : null;
  res.json({ ...d.toObject(), choristes: undefined, maSoumission, ficheLiee: !!choriste });
};

/** Dirigeants à qui un choriste peut adresser son rendu */
export const destinataires = async (_, res) => {
  const users = await User.find({ ...FILTRE_DIRIGEANTS, actif: { $ne: false } }).select('nom role').sort({ nom: 1 });
  res.json(users);
};

const preparer = (body) => {
  const data = { ...body };
  delete data._id; delete data.creePar; delete data.compteur; delete data.soumissions;
  if (data.chant === '') data.chant = null;
  if (data.audioReference === '') data.audioReference = null;
  if (data.cible === 'Individuel') {
    data.pupitres = [];
    if (!data.choristes?.length) throw new Error('Choisissez au moins un choriste');
  } else if (data.cible === 'Groupe' || data.pupitres) {
    data.cible = 'Groupe';
    data.choristes = [];
    if (!data.pupitres?.length) data.pupitres = ['Tous'];
  }
  return data;
};

export const create = async (req, res) => {
  try {
    const data = preparer({ cible: 'Groupe', ...req.body });
    const d = await Devoir.create({ ...data, chant: data.chant || undefined, audioReference: data.audioReference || undefined, creePar: req.user.id });
    res.status(201).json(d);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const update = async (req, res) => {
  try {
    const d = await Devoir.findById(req.params.id);
    if (!d) return res.status(404).json({ message: 'Devoir introuvable' });
    if (!peutModifierDevoir(d, req.user)) return res.status(403).json({ message: 'Seul le dirigeant qui a donné ce devoir peut le modifier' });
    Object.assign(d, preparer(req.body));
    await d.save();
    res.json(d);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const remove = async (req, res) => {
  const d = await Devoir.findById(req.params.id);
  if (!d) return res.status(404).json({ message: 'Devoir introuvable' });
  if (!peutModifierDevoir(d, req.user)) return res.status(403).json({ message: 'Seul le dirigeant qui a donné ce devoir peut le supprimer' });
  const soumissions = await Soumission.find({ devoir: d._id });
  soumissions.forEach((s) => supprimerFichier(s.audioUrl));
  await Soumission.deleteMany({ devoir: d._id });
  await d.deleteOne();
  res.json({ message: 'Devoir supprimé' });
};

/** À qui s'adresse le rendu (choix du choriste) */
async function lireDestinataire(body, devoir) {
  const mode = ['auteur', 'dirigeant', 'tous'].includes(body.destinataire)
    ? body.destinataire
    : devoir.cible === 'Individuel' ? 'auteur' : 'tous';
  if (mode !== 'dirigeant') return { mode };
  const u = await User.findOne({ ...FILTRE_DIRIGEANTS, _id: body.destinataireUser, actif: { $ne: false } });
  if (!u) throw new Error('Choisissez le dirigeant à qui vous répondez');
  return { mode, user: u._id };
}

// Envoi (ou renvoi) de l'audio d'un choriste
export const soumettre = async (req, res) => {
  const annuler = (status, message) => {
    if (req.file) supprimerFichier(`/uploads/devoirs/${req.file.filename}`);
    return res.status(status).json({ message });
  };
  try {
    if (!req.file) return res.status(400).json({ message: 'Ajoutez un fichier audio (mp3, m4a, wav, ogg…)' });
    const devoir = await Devoir.findById(req.params.id);
    if (!devoir) return annuler(404, 'Devoir introuvable');

    let choristeId;
    if (estCorrecteur(req.user) && req.body.choriste) {
      choristeId = req.body.choriste; // le dirigeant dépose pour un choriste
    } else {
      if (devoir.statut === 'Clôturé') return annuler(400, 'Ce devoir est clôturé');
      const c = await monChoriste(req.user);
      if (!c) return annuler(400, 'Votre compte n\'est lié à aucune fiche choriste. Contactez l\'administrateur.');
      if (!concerne(devoir, c)) return annuler(403, 'Ce devoir ne vous est pas adressé');
      choristeId = c._id;
    }

    const destinataire = await lireDestinataire(req.body, devoir);
    const fichier = {
      audioUrl: `/uploads/devoirs/${req.file.filename}`,
      filename: req.file.originalname,
      taille: req.file.size,
      message: req.body.message,
      destinataire,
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
    return annuler(400, err.message);
  }
};

async function soumissionAccessible(req, res) {
  const s = await Soumission.findById(req.params.sid);
  if (!s) { res.status(404).json({ message: 'Rendu introuvable' }); return null; }
  const devoir = await Devoir.findById(s.devoir);
  if (!devoir || !voitSoumission(s, devoir, req.user)) {
    res.status(403).json({ message: 'Ce rendu a été adressé en privé à un autre dirigeant' });
    return null;
  }
  return s;
}

export const corriger = async (req, res) => {
  const s = await soumissionAccessible(req, res);
  if (!s) return;
  const { statut, commentaire, note } = req.body;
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
  const s = await soumissionAccessible(req, res);
  if (!s) return;
  supprimerFichier(s.audioUrl);
  await s.deleteOne();
  res.json({ message: 'Rendu supprimé' });
};
