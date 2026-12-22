import Chant from '../models/Chant.js';
import Seance from '../models/Seance.js';
import Recueil, { FORMATS } from '../models/Recueil.js';
import { supprimerFichier } from '../config/upload.js';
import { sectionsPartitions } from '../config/permissions.js';

/** Le gestionnaire des partitions ne classe que celles de sa (ses) chorale(s) */
const verifierChorale = (user, chorale) => {
  if (!sectionsPartitions(user).includes(chorale || 'Voix')) throw Object.assign(new Error(`Vous classez les partitions de la chorale ${sectionsPartitions(user).join(' et ').toLowerCase() || 'qui vous est confiée'}`), { status: 403 });
};

const avecRecueils = (q) => q.populate('partitions.recueil', 'nom format emplacement');

export const getAll = async (req, res) => {
  const { categorie, actif } = req.query;
  const filter = {};
  if (categorie) filter.categorie = categorie;
  if (actif !== undefined) filter.actif = actif === 'true';
  const chants = await avecRecueils(Chant.find(filter)).sort({ titre: 1 });
  res.json(chants);
};

export const getOne = async (req, res) => {
  const c = await avecRecueils(Chant.findById(req.params.id));
  if (!c) return res.status(404).json({ message: 'Chant introuvable' });
  // Dernières fois où ce cantique a été chanté (comptes rendus publiés)
  const chante = await Seance.find({ 'compteRendu.morceaux.chant': c._id }).select('date type titre section compteRendu.morceaux')
    .populate('compteRendu.morceaux.dirigeant', 'nom').sort({ date: -1 }).limit(10);
  const total = await Seance.countDocuments({ 'compteRendu.morceaux.chant': c._id });
  // Pour chaque séance : qui a dirigé ce cantique
  const seances = chante.map((s) => {
    const m = s.compteRendu.morceaux.find((x) => String(x.chant) === String(c._id));
    return { _id: s._id, date: s.date, type: s.type, titre: s.titre, section: s.section, dirigePar: m?.dirigeant?.nom || m?.dirigeantExterne || '' };
  });
  res.json({ ...c.toObject(), historique: { total, seances } });
};

// Les partitions se gèrent à part (gestionnaire des partitions)
const sansPartitions = (body) => { const d = { ...body }; delete d.partitions; delete d._id; return d; };

export const create = async (req, res) => {
  try {
    res.status(201).json(await Chant.create(sansPartitions(req.body)));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const update = async (req, res) => {
  try {
    const c = await Chant.findByIdAndUpdate(req.params.id, sansPartitions(req.body), { new: true, runValidators: true });
    if (!c) return res.status(404).json({ message: 'Chant introuvable' });
    res.json(c);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const remove = async (req, res) => {
  const chant = await Chant.findById(req.params.id);
  chant?.partitions?.forEach((p) => supprimerFichier(p.url));
  await Chant.findByIdAndDelete(req.params.id);
  res.json({ message: 'Chant supprimé' });
};

// ---------- Partitions : classement et fichiers PDF ----------

/** Lit les champs de classement envoyés (formulaire multipart) */
async function lireClassement(body) {
  const out = {};
  if (body.chorale !== undefined) out.chorale = body.chorale === 'Instrumentale' ? 'Instrumentale' : 'Voix';
  if (body.format !== undefined) {
    if (!FORMATS.includes(body.format)) throw new Error('Format de partition inconnu');
    out.format = body.format;
  }
  if (body.recueil !== undefined) {
    if (body.recueil) {
      const r = await Recueil.findById(body.recueil);
      if (!r) throw new Error('Recueil introuvable');
      out.recueil = r._id;
      out.format = r.format;
      out.chorale = r.chorale || 'Voix';
    } else out.recueil = null;
  }
  ['titre', 'numero', 'emplacement', 'pupitre'].forEach((k) => { if (body[k] !== undefined) out[k] = String(body[k]).trim(); });
  if (body.exemplaires !== undefined) out.exemplaires = body.exemplaires === '' ? undefined : Number(body.exemplaires);
  return out;
}

const fichierDe = (file) => (file ? {
  url: `/uploads/partitions/${file.filename}`,
  filename: file.originalname,
  taille: file.size
} : {});

export const ajouterPartition = async (req, res) => {
  const annuler = (status, message) => {
    if (req.file) supprimerFichier(`/uploads/partitions/${req.file.filename}`);
    return res.status(status).json({ message });
  };
  try {
    const c = await Chant.findById(req.params.id);
    if (!c) return annuler(404, 'Chant introuvable');
    const classement = await lireClassement(req.body);
    verifierChorale(req.user, classement.chorale);
    if (!req.file && !classement.recueil && !classement.emplacement && !classement.numero) {
      return annuler(400, 'Ajoutez un fichier PDF ou indiquez où la partition est rangée');
    }
    c.partitions.push({
      format: 'Partition libre',
      pupitre: 'Tous',
      ...classement,
      titre: classement.titre || req.file?.originalname.replace(/\.pdf$/i, '') || 'Partition',
      ...fichierDe(req.file),
      ajoutePar: req.user.id
    });
    await c.save();
    res.status(201).json(await avecRecueils(Chant.findById(c._id)));
  } catch (err) {
    return annuler(err.status || 400, err.message);
  }
};

export const modifierPartition = async (req, res) => {
  const annuler = (status, message) => {
    if (req.file) supprimerFichier(`/uploads/partitions/${req.file.filename}`);
    return res.status(status).json({ message });
  };
  try {
    const c = await Chant.findById(req.params.id);
    if (!c) return annuler(404, 'Chant introuvable');
    const p = c.partitions.id(req.params.pid);
    if (!p) return annuler(404, 'Partition introuvable');
    const classement = await lireClassement(req.body);
    verifierChorale(req.user, p.chorale);
    if (classement.chorale) verifierChorale(req.user, classement.chorale);
    if (req.file) supprimerFichier(p.url);
    else if (req.body.retirerFichier === 'true') { supprimerFichier(p.url); p.url = undefined; p.filename = undefined; p.taille = undefined; }
    Object.assign(p, classement, fichierDe(req.file));
    await c.save();
    res.json(await avecRecueils(Chant.findById(c._id)));
  } catch (err) {
    return annuler(err.status || 400, err.message);
  }
};

export const supprimerPartition = async (req, res) => {
  const c = await Chant.findById(req.params.id);
  if (!c) return res.status(404).json({ message: 'Chant introuvable' });
  const p = c.partitions.id(req.params.pid);
  if (!p) return res.status(404).json({ message: 'Partition introuvable' });
  if (!sectionsPartitions(req.user).includes(p.chorale || 'Voix')) return res.status(403).json({ message: "Cette partition relève de l'autre chorale" });
  supprimerFichier(p.url);
  p.deleteOne();
  await c.save();
  res.json(await avecRecueils(Chant.findById(c._id)));
};

/** Vue d'ensemble du classement, pour le gestionnaire des partitions */
export const classement = async (req, res) => {
  const gerees = sectionsPartitions(req.user);
  const chorale = ['Voix', 'Instrumentale'].includes(req.query.chorale) ? req.query.chorale : null;
  const garder = (p) => (chorale ? (p.chorale || 'Voix') === chorale : true) && gerees.includes(p.chorale || 'Voix');
  const chants = await avecRecueils(Chant.find().select('titre numero tonalite partitions actif')).sort({ titre: 1 });
  const partitions = [];
  const sansPartition = [];
  chants.forEach((c) => {
    const miennes = c.partitions.filter(garder);
    if (!miennes.length) sansPartition.push({ _id: c._id, titre: c.titre, numero: c.numero });
    miennes.forEach((p) => partitions.push({
      ...p.toObject(),
      chant: { _id: c._id, titre: c.titre, numero: c.numero, tonalite: c.tonalite }
    }));
  });
  res.json({ formats: FORMATS, chorales: gerees, partitions, sansPartition });
};
