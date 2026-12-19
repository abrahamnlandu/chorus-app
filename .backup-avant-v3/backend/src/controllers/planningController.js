import Seance from '../models/Seance.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { sendMail } from '../config/mailer.js';
import { DIRECTION } from '../middlewares/auth.js';

/**
 * Semaine type de la chorale (0 = dimanche … 6 = samedi)
 *  - Mardi    : répétition
 *  - Mercredi : culte, la chorale preste à partir de 15 h
 *  - Jeudi    : culte
 *  - Samedi   : répétition
 *  - Dimanche : culte (la chorale instrumentale peut prester) puis répétition après le culte
 */
export const SEMAINE_TYPE = [
  { jour: 2, type: 'Répétition', heure: '', titre: 'Répétition du mardi' },
  { jour: 3, type: 'Culte', heure: '15:00', titre: 'Culte du mercredi' },
  { jour: 4, type: 'Culte', heure: '', titre: 'Culte du jeudi' },
  { jour: 6, type: 'Répétition', heure: '', titre: 'Répétition du samedi' },
  { jour: 0, type: 'Culte', heure: '', titre: 'Culte du dimanche' },
  { jour: 0, type: 'Répétition', heure: 'Après le culte', titre: 'Répétition après le culte' }
];

const populate = (q) => q
  .populate('dirigeant', 'nom role telephone')
  .populate('dirigeantInitial', 'nom')
  .populate('chants', 'titre numero partitions');

// "YYYY-MM-DD" → Date à minuit UTC (même convention que le reste de l'application)
const jourUTC = (s) => new Date(`${String(s).slice(0, 10)}T00:00:00.000Z`);

const messageSysteme = (auteur, texte, seance) =>
  Message.create({ auteur, texte, seance, systeme: true });

const formatSeance = (s) =>
  `${s.titre || s.type} du ${new Date(s.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}`;

export const getAll = async (req, res) => {
  const { debut, fin } = req.query;
  const filter = {};
  if (debut || fin) {
    filter.date = {};
    if (debut) filter.date.$gte = jourUTC(debut);
    if (fin) filter.date.$lte = jourUTC(fin);
  }
  const seances = await populate(Seance.find(filter)).sort({ date: 1, type: -1 });
  res.json(seances);
};

export const getSemaineType = (_, res) => res.json(SEMAINE_TYPE);

// Génère les séances de la semaine type à partir d'un lundi, sans écraser l'existant
export const generer = async (req, res) => {
  const lundi = jourUTC(req.body.debut);
  const semaines = Math.min(Math.max(Number(req.body.semaines) || 1, 1), 8);
  let crees = 0;
  for (let w = 0; w < semaines; w++) {
    for (const slot of SEMAINE_TYPE) {
      const decalage = slot.jour === 0 ? 6 : slot.jour - 1; // lundi = 0 … dimanche = 6
      const date = new Date(lundi);
      date.setUTCDate(lundi.getUTCDate() + w * 7 + decalage);
      const r = await Seance.updateOne(
        { date, type: slot.type, section: 'Toute la chorale' },
        { $setOnInsert: { heure: slot.heure, titre: slot.titre, statut: 'À pourvoir' } },
        { upsert: true }
      );
      if (r.upsertedCount) crees++;
    }
  }
  res.json({ crees, message: crees ? `${crees} séance(s) ajoutée(s) au planning` : 'Le planning de cette période existe déjà' });
};

export const create = async (req, res) => {
  try {
    const data = { ...req.body, date: jourUTC(req.body.date) };
    if (data.dirigeant) data.statut = 'Confirmée';
    const s = await Seance.create(data);
    res.status(201).json(await populate(Seance.findById(s._id)));
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: 'Cette séance existe déjà à cette date' });
    res.status(400).json({ message: err.message });
  }
};

export const update = async (req, res) => {
  const data = { ...req.body };
  if (data.date) data.date = jourUTC(data.date);
  if ('dirigeant' in data) {
    if (!data.dirigeant) { data.dirigeant = null; data.statut = data.statut || 'À pourvoir'; }
    else if (!data.statut || data.statut === 'À pourvoir' || data.statut === 'Remplaçant recherché') data.statut = 'Confirmée';
  }
  const s = await populate(Seance.findByIdAndUpdate(req.params.id, data, { new: true }));
  if (!s) return res.status(404).json({ message: 'Séance introuvable' });
  res.json(s);
};

export const remove = async (req, res) => {
  await Seance.findByIdAndDelete(req.params.id);
  res.json({ message: 'Séance supprimée' });
};

// Un dirigeant se propose pour une séance libre ou prend le relais d'un collègue
export const prendre = async (req, res) => {
  const s = await Seance.findById(req.params.id);
  if (!s) return res.status(404).json({ message: 'Séance introuvable' });
  if (s.dirigeant && s.statut === 'Confirmée' && String(s.dirigeant) !== req.user.id) {
    return res.status(400).json({ message: 'Cette séance a déjà un dirigeant' });
  }
  const relais = s.statut === 'Remplaçant recherché';
  s.dirigeant = req.user.id;
  s.statut = 'Confirmée';
  await s.save();
  await messageSysteme(req.user.id,
    relais ? `${req.user.nom} prend le relais pour la ${formatSeance(s)}.` : `${req.user.nom} dirigera la ${formatSeance(s)}.`,
    s._id);
  res.json(await populate(Seance.findById(s._id)));
};

// Le dirigeant prévu signale qu'il est indisponible : les autres sont prévenus
export const indisponible = async (req, res) => {
  const s = await Seance.findById(req.params.id);
  if (!s) return res.status(404).json({ message: 'Séance introuvable' });
  const estLeDirigeant = s.dirigeant && String(s.dirigeant) === req.user.id;
  if (!estLeDirigeant && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Seul le dirigeant prévu peut signaler son indisponibilité' });
  }
  s.dirigeantInitial = s.dirigeant;
  s.dirigeant = null;
  s.statut = 'Remplaçant recherché';
  s.motifIndisponibilite = req.body.motif || '';
  await s.save();

  const texte = `${req.user.nom} est indisponible pour la ${formatSeance(s)}`
    + (s.motifIndisponibilite ? ` (${s.motifIndisponibilite})` : '')
    + '. Qui peut prendre le relais ?';
  await messageSysteme(req.user.id, texte, s._id);

  // Prévenir les autres dirigeants par email
  const collegues = await User.find({ role: { $in: DIRECTION }, _id: { $ne: req.user.id }, actif: { $ne: false } });
  await Promise.all(collegues.filter((u) => u.email).map((u) => sendMail({
    to: u.email,
    subject: `[Chorus] Remplaçant recherché : ${formatSeance(s)}`,
    html: `<p>Bonjour ${u.nom},</p><p>${texte}</p><p>Ouvrez le planning de Chorus pour prendre le relais.</p>`
  }).catch(() => {})));

  res.json(await populate(Seance.findById(s._id)));
};
