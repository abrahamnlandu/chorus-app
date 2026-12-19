import Seance from '../models/Seance.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { sendMail } from '../config/mailer.js';
import { peut, ROLES_DIRIGEANTS, FILTRE_DIRIGEANTS } from '../config/permissions.js';
import Presence from '../models/Presence.js';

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
  .populate('affectePar', 'nom')
  .populate('volontaires', 'nom telephone')
  .populate('pointeur', 'nom role')
  .populate('chants', 'titre numero partitions')
  .populate('compteRendu.chants', 'titre numero auteur')
  .populate('compteRendu.dirigeant', 'nom role')
  .populate('compteRendu.publiePar', 'nom role');

// "YYYY-MM-DD" → Date à minuit UTC (même convention que le reste de l'application)
const jourUTC = (s) => new Date(`${String(s).slice(0, 10)}T00:00:00.000Z`);
const aujourdhui = () => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };

const messageSysteme = (auteur, texte, seance) =>
  Message.create({ auteur, texte, seance, systeme: true }).catch(() => {});

const formatSeance = (s) =>
  `${(s.titre || s.type).toLowerCase()} du ${new Date(s.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}`;

const estDirigeantAffecte = (s, user) => s.dirigeant && String(s.dirigeant._id || s.dirigeant) === user.id;

/** Les personnes qui organisent le planning : le(s) responsable(s), à défaut l'administrateur */
async function organisateurs(saufId) {
  const filtre = { actif: { $ne: false }, _id: { $ne: saufId } };
  const resp = await User.find({ ...filtre, role: 'responsable' });
  return resp.length ? resp : User.find({ ...filtre, role: 'admin' });
}

const prevenir = (users, sujet, texte) => Promise.all(
  users.filter((u) => u.email).map((u) => sendMail({
    to: u.email,
    subject: `[Chorus] ${sujet}`,
    html: `<p>Bonjour ${u.nom},</p><p>${texte}</p><p>Ouvrez le planning de Chorus pour en savoir plus.</p>`
  }).catch(() => {}))
);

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
        { $setOnInsert: { heure: slot.heure, titre: slot.titre, statut: 'À affecter' } },
        { upsert: true }
      );
      if (r.upsertedCount) crees++;
    }
  }
  res.json({ crees, message: crees ? `${crees} séance(s) ajoutée(s) au planning` : 'Le planning de cette période existe déjà' });
};

/** Applique l'affectation d'un dirigeant à une séance (par le responsable) */
async function affecter(s, dirigeantId, user) {
  if (!dirigeantId) {
    s.dirigeant = null;
    if (s.statut !== 'Annulée') s.statut = 'À affecter';
    return null;
  }
  const d = await User.findOne({ ...FILTRE_DIRIGEANTS, _id: dirigeantId, actif: { $ne: false } });
  if (!d) throw new Error('Choisissez un dirigeant');
  s.dirigeant = d._id;
  s.affectePar = user.id;
  s.affecteLe = new Date();
  s.reponduLe = undefined;
  s.motifIndisponibilite = undefined;
  s.volontaires = [];
  // Le responsable qui s'affecte lui-même n'a pas à se répondre
  s.statut = String(d._id) === user.id ? 'Confirmée' : 'En attente de réponse';
  return d;
}

export const create = async (req, res) => {
  try {
    const { dirigeant, compteRendu, volontaires, ...reste } = req.body; // eslint-disable-line no-unused-vars
    const s = new Seance({ ...reste, date: jourUTC(req.body.date), statut: 'À affecter' });
    const d = await affecter(s, dirigeant, req.user);
    await s.save();
    if (d && String(d._id) !== req.user.id) {
      await prevenir([d], `Vous êtes affecté : ${formatSeance(s)}`, `${req.user.nom} vous a confié la ${formatSeance(s)}. Merci d'indiquer si vous êtes disponible.`);
    }
    res.status(201).json(await populate(Seance.findById(s._id)));
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: 'Cette séance existe déjà à cette date' });
    res.status(400).json({ message: err.message });
  }
};

const CHAMPS_ORGANISATION = ['titre', 'heure', 'section', 'instrumentalePreste', 'notes', 'chants']; // + date, pointeur, dirigeant, statut
const CHAMPS_DIRIGEANT = ['chants', 'notes']; // le dirigeant affecté prépare sa séance

export const update = async (req, res) => {
  try {
    const s = await Seance.findById(req.params.id);
    if (!s) return res.status(404).json({ message: 'Séance introuvable' });
    const organise = peut(req.user, 'planning.organiser');
    if (!organise && !estDirigeantAffecte(s, req.user)) {
      return res.status(403).json({ message: 'Seul le dirigeant responsable organise le planning' });
    }

    const champs = organise ? CHAMPS_ORGANISATION : CHAMPS_DIRIGEANT;
    champs.forEach((k) => { if (k in req.body) s[k] = req.body[k]; });
    if (organise && 'date' in req.body) s.date = jourUTC(req.body.date);
    if (organise && 'pointeur' in req.body) s.pointeur = req.body.pointeur || null;

    let nouveau = null;
    if (organise && 'dirigeant' in req.body && String(req.body.dirigeant || '') !== String(s.dirigeant || '')) {
      nouveau = await affecter(s, req.body.dirigeant, req.user);
    }
    if (organise && 'statut' in req.body) {
      if (req.body.statut === 'Annulée') s.statut = 'Annulée';
      else if (s.statut === 'Annulée') s.statut = s.dirigeant ? 'En attente de réponse' : 'À affecter';
    }
    await s.save();

    if (nouveau && String(nouveau._id) !== req.user.id) {
      await messageSysteme(req.user.id, `${req.user.nom} a confié la ${formatSeance(s)} à ${nouveau.nom}.`, s._id);
      await prevenir([nouveau], `Vous êtes affecté : ${formatSeance(s)}`,
        `${req.user.nom} vous a confié la ${formatSeance(s)}. Merci d'indiquer dans le planning si vous êtes disponible.`);
    }
    res.json(await populate(Seance.findById(s._id)));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const remove = async (req, res) => {
  await Seance.findByIdAndDelete(req.params.id);
  res.json({ message: 'Séance supprimée' });
};

// Le dirigeant affecté confirme qu'il sera là
export const confirmer = async (req, res) => {
  const s = await Seance.findById(req.params.id);
  if (!s) return res.status(404).json({ message: 'Séance introuvable' });
  if (!estDirigeantAffecte(s, req.user)) return res.status(403).json({ message: 'Cette séance ne vous est pas confiée' });
  if (s.statut === 'Annulée') return res.status(400).json({ message: 'Cette séance est annulée' });
  s.statut = 'Confirmée';
  s.reponduLe = new Date();
  await s.save();
  res.json(await populate(Seance.findById(s._id)));
};

// Le dirigeant affecté (ou le responsable pour lui) signale qu'il n'est pas disponible
export const indisponible = async (req, res) => {
  const s = await Seance.findById(req.params.id);
  if (!s) return res.status(404).json({ message: 'Séance introuvable' });
  if (!s.dirigeant) return res.status(400).json({ message: 'Aucun dirigeant n\'est affecté à cette séance' });
  const pourLui = estDirigeantAffecte(s, req.user);
  if (!pourLui && !peut(req.user, 'planning.organiser')) {
    return res.status(403).json({ message: 'Seul le dirigeant affecté peut signaler son indisponibilité' });
  }
  const absent = await User.findById(s.dirigeant);
  s.dirigeantInitial = s.dirigeant;
  s.dirigeant = null;
  s.statut = 'Remplaçant à désigner';
  s.motifIndisponibilite = req.body.motif || '';
  s.reponduLe = new Date();
  s.volontaires = [];
  await s.save();

  const qui = pourLui ? req.user.nom : absent?.nom || 'Le dirigeant prévu';
  const texte = `${qui} n'est pas disponible pour la ${formatSeance(s)}`
    + (s.motifIndisponibilite ? ` (${s.motifIndisponibilite})` : '')
    + '. Les dirigeants disponibles peuvent le signaler ; le responsable désignera le remplaçant.';
  await messageSysteme(req.user.id, texte, s._id);

  const destinataires = await User.find({ role: { $in: ['admin', ...ROLES_DIRIGEANTS] }, _id: { $nin: [req.user.id, s.dirigeantInitial] }, actif: { $ne: false } });
  await prevenir(destinataires, `Remplaçant à désigner : ${formatSeance(s)}`, texte);

  res.json(await populate(Seance.findById(s._id)));
};

// Un autre dirigeant signale qu'il est disponible pour remplacer (le responsable décide)
export const volontaire = async (req, res) => {
  const s = await Seance.findById(req.params.id);
  if (!s) return res.status(404).json({ message: 'Séance introuvable' });
  if (!['Remplaçant à désigner', 'À affecter'].includes(s.statut)) {
    return res.status(400).json({ message: 'Cette séance a déjà un dirigeant' });
  }
  if (String(s.dirigeantInitial || '') === req.user.id) {
    return res.status(400).json({ message: 'Vous vous êtes déclaré indisponible pour cette séance' });
  }
  const deja = s.volontaires.some((v) => String(v) === req.user.id);
  s.volontaires = deja ? s.volontaires.filter((v) => String(v) !== req.user.id) : [...s.volontaires, req.user.id];
  await s.save();

  if (!deja) {
    const texte = `${req.user.nom} est disponible pour la ${formatSeance(s)}.`;
    await messageSysteme(req.user.id, texte, s._id);
    await prevenir(await organisateurs(req.user.id), `Dirigeant disponible : ${formatSeance(s)}`,
      `${texte} Vous pouvez lui confier la séance depuis le planning.`);
  }
  res.json(await populate(Seance.findById(s._id)));
};

/** Suivi des dirigeants pour le responsable : séances confiées, réponses, indisponibilités */
export const charge = async (req, res) => {
  const debut = req.query.debut ? jourUTC(req.query.debut) : aujourdhui();
  const fin = req.query.fin ? jourUTC(req.query.fin) : new Date(debut.getTime() + 28 * 86400000);
  const ilYa30 = new Date(aujourdhui().getTime() - 30 * 86400000);
  const [dirigeants, seances, conduites] = await Promise.all([
    User.find({ ...FILTRE_DIRIGEANTS, actif: { $ne: false } }).select('nom role telephone email aussiDirigeant choristeId')
      .populate('choristeId', 'nom prenom genre pupitre instrument telephone email').sort({ nom: 1 }),
    Seance.find({ date: { $gte: debut, $lte: fin }, statut: { $ne: 'Annulée' } }).select('date type titre dirigeant dirigeantInitial statut volontaires'),
    // Séances réellement conduites (d'après les listes de présence des 30 derniers jours)
    Presence.aggregate([
      { $match: { date: { $gte: ilYa30 }, dirigeant: { $ne: null } } },
      { $group: { _id: '$dirigeant', n: { $sum: 1 } } }
    ])
  ]);
  const conduitesPar = Object.fromEntries(conduites.map((c) => [String(c._id), c.n]));
  const lignes = dirigeants.map((d) => {
    const id = String(d._id);
    const miennes = seances.filter((s) => String(s.dirigeant || '') === id);
    return {
      dirigeant: d,
      total: miennes.length,
      confirmees: miennes.filter((s) => s.statut === 'Confirmée').length,
      enAttente: miennes.filter((s) => s.statut === 'En attente de réponse').length,
      indisponibilites: seances.filter((s) => String(s.dirigeantInitial || '') === id && s.statut === 'Remplaçant à désigner').length,
      volontariats: seances.filter((s) => s.volontaires.some((v) => String(v) === id)).length,
      conduites: conduitesPar[id] || 0,
      prochaine: miennes.sort((a, b) => a.date - b.date)[0] || null
    };
  });
  res.json({
    debut, fin, lignes,
    aAffecter: seances.filter((s) => s.statut === 'À affecter').length,
    aRemplacer: seances.filter((s) => s.statut === 'Remplaçant à désigner').length,
    enAttente: seances.filter((s) => s.statut === 'En attente de réponse').length
  });
};

/* ------------------------------------------------------------------ */
/* Après la séance : cantiques chantés et dirigeant qui a conduit      */
/* ------------------------------------------------------------------ */

const listeChants = (cr) => [
  ...(cr.chants || []).map((c) => (c.numero ? `${c.numero}. ${c.titre}` : c.titre)),
  ...(cr.autresChants || [])
];

/**
 * Comptes rendus publiés (les plus récents d'abord) et, pour le gestionnaire des partitions,
 * les séances passées qui attendent encore leur liste de cantiques.
 */
export const comptesRendus = async (req, res) => {
  const limite = Math.min(Number(req.query.limite) || 40, 200);
  const publies = await populate(Seance.find({ 'compteRendu.publieLe': { $ne: null } }))
    .sort({ date: -1, type: 1 }).limit(limite);
  const out = { publies };
  if (peut(req.user, 'seances.publier')) {
    const depuis = new Date(aujourdhui().getTime() - 21 * 86400000);
    const aPublier = await populate(Seance.find({
      date: { $gte: depuis, $lte: aujourdhui() },
      statut: { $ne: 'Annulée' },
      'compteRendu.publieLe': null
    })).sort({ date: -1, type: 1 });
    // Le dirigeant noté sur la liste de présence est le plus fiable
    const presences = await Presence.find({ seance: { $in: aPublier.map((x) => x._id) } })
      .select('seance dirigeant dirigeantExterne').populate('dirigeant', 'nom role').lean();
    out.aPublier = aPublier.map((x) => {
      const p = presences.find((y) => String(y.seance) === String(x._id));
      return { ...x.toObject(), dirigeantPresence: p?.dirigeant || null, dirigeantExternePresence: p?.dirigeantExterne || '' };
    });
  }
  res.json(out);
};

export const publierCompteRendu = async (req, res) => {
  try {
    const s = await Seance.findById(req.params.id);
    if (!s) return res.status(404).json({ message: 'Séance introuvable' });
    if (s.date > aujourdhui()) return res.status(400).json({ message: 'La séance n\'a pas encore eu lieu' });
    const b = req.body;
    const chants = [...new Set((b.chants || []).map(String))];
    const autresChants = (b.autresChants || []).map((t) => String(t).trim()).filter(Boolean);
    if (!chants.length && !autresChants.length) return res.status(400).json({ message: 'Indiquez au moins un cantique chanté' });

    let dirigeant = null;
    if (b.dirigeant) {
      const d = await User.findOne({ ...FILTRE_DIRIGEANTS, _id: b.dirigeant });
      if (!d) return res.status(400).json({ message: 'Le dirigeant choisi n\'est pas un dirigeant' });
      dirigeant = d;
    }
    const premiere = !s.compteRendu?.publieLe;
    s.compteRendu = {
      chants,
      autresChants,
      dirigeant: dirigeant?._id || null,
      dirigeantExterne: dirigeant ? '' : String(b.dirigeantExterne || '').trim(),
      remarques: String(b.remarques || '').trim(),
      publiePar: req.user.id,
      publieLe: premiere ? new Date() : s.compteRendu.publieLe
    };
    await s.save();
    const complet = await populate(Seance.findById(s._id));

    // Annonce dans la discussion de la chorale à la première publication
    if (premiere) {
      const cr = complet.compteRendu;
      const qui = cr.dirigeant?.nom || cr.dirigeantExterne;
      const texte = `🎵 Cantiques chantés — ${formatSeance(complet)}${qui ? ` (dirigée par ${qui})` : ''} :\n${listeChants(cr).map((c) => `• ${c}`).join('\n')}`;
      await Message.create({ canal: 'chorale', auteur: req.user.id, texte, seance: s._id, systeme: true }).catch(() => {});
    }
    res.json(complet);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const retirerCompteRendu = async (req, res) => {
  const s = await Seance.findById(req.params.id);
  if (!s) return res.status(404).json({ message: 'Séance introuvable' });
  s.compteRendu = undefined;
  await s.save();
  res.json(await populate(Seance.findById(s._id)));
};
