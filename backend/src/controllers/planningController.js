import Seance from '../models/Seance.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import Presence from '../models/Presence.js';
import { sendMail } from '../config/mailer.js';
import {
  peut, estDirigeant, ROLES_DIRIGEANTS, FILTRE_DIRIGEANTS, SECTIONS,
  organisePlanning, concerneSection, sectionsPartitions
} from '../config/permissions.js';
import { ferieDu } from '../config/joursFeries.js';

/**
 * Semaines types (0 = dimanche … 6 = samedi).
 *
 * Chorale voix
 *  - Mardi    : répétition de 15 h 30 à 17 h 30
 *  - Mercredi : culte, prestation de 15 h 45 à 16 h 00
 *  - Jeudi    : culte, prestation de 15 h 45 à 16 h 00
 *  - Samedi   : répétition
 *  - Dimanche : culte (prestation de 8 h 20 à 8 h 45), puis répétition de 13 h 00 à 15 h 00
 * Chorale instrumentale
 *  - Samedi   : répétition de 14 h à 15 h 30
 *  - Dimanche : répétition après le culte, de 13 h à 15 h
 *
 * Les jours fériés de la RDC ont un culte ; s'il tombe un jour de culte, le culte a lieu le matin.
 */
export const SEMAINES_TYPES = {
  Voix: [
    { jour: 2, type: 'Répétition', heure: '15:30 – 17:30', titre: 'Répétition du mardi' },
    { jour: 3, type: 'Culte', heure: '15:45 – 16:00', titre: 'Culte du mercredi' },
    { jour: 4, type: 'Culte', heure: '15:45 – 16:00', titre: 'Culte du jeudi' },
    { jour: 6, type: 'Répétition', heure: '', titre: 'Répétition du samedi' },
    { jour: 0, type: 'Culte', heure: '08:20 – 08:45', titre: 'Culte du dimanche' },
    { jour: 0, type: 'Répétition', heure: '13:00 – 15:00', titre: 'Répétition du dimanche' }
  ],
  Instrumentale: [
    { jour: 6, type: 'Répétition', heure: '14:00 – 15:30', titre: 'Répétition instrumentale du samedi' },
    { jour: 0, type: 'Répétition', heure: '13:00 – 15:00', titre: 'Répétition instrumentale du dimanche' }
  ]
};
const JOURS_DE_CULTE = [3, 4, 0];

const populate = (q) => q
  .populate('dirigeant', 'nom role telephone')
  .populate('codirigeants.user', 'nom role telephone')
  .populate('dirigeantInitial', 'nom')
  .populate('affectePar', 'nom')
  .populate('volontaires', 'nom telephone')
  .populate('pointeur', 'nom role')
  .populate('publieur', 'nom role')
  .populate('chants', 'titre numero partitions')
  .populate('compteRendu.morceaux.chant', 'titre numero')
  // La fiche liée au compte donne « Fr. Prénom Nom » dans les listes publiées
  .populate({ path: 'compteRendu.morceaux.dirigeant', select: 'nom role choristeId', populate: { path: 'choristeId', select: 'nom prenom genre' } })
  .populate({ path: 'compteRendu.dirigeants', select: 'nom role choristeId', populate: { path: 'choristeId', select: 'nom prenom genre' } })
  .populate('compteRendu.publiePar', 'nom role');

// "YYYY-MM-DD" → Date à minuit UTC (même convention que le reste de l'application)
const jourUTC = (s) => new Date(`${String(s).slice(0, 10)}T00:00:00.000Z`);
const aujourdhui = () => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };
const idDe = (v) => String(v?._id || v || '');

const messageSysteme = (auteur, texte, seance) =>
  Message.create({ auteur, texte, seance, systeme: true }).catch(() => {});

const formatSeance = (s) =>
  `${(s.titre || s.type).toLowerCase()} du ${new Date(s.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}`;

const estPrincipal = (s, user) => s.dirigeant && idDe(s.dirigeant) === user.id;
const estCodirigeant = (s, user) => (s.codirigeants || []).some((c) => idDe(c.user) === user.id);
/** Le dirigeant principal ou un codirigeant de la séance */
export const dirigeDeSeance = (s, user) => estPrincipal(s, user) || estCodirigeant(s, user);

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

/** Filtre des séances visibles : chaque membre voit sa (ses) chorale(s) */
const filtreChorales = (user, chorale) => {
  const mes = user.choralesConcernees || SECTIONS;
  const voulues = chorale && SECTIONS.includes(chorale) ? mes.filter((x) => x === chorale) : mes;
  return { section: { $in: [...voulues, 'Toute la chorale'] } };
};

export const getAll = async (req, res) => {
  const { debut, fin } = req.query;
  const filter = filtreChorales(req.user, req.query.chorale);
  if (debut || fin) {
    filter.date = {};
    if (debut) filter.date.$gte = jourUTC(debut);
    if (fin) filter.date.$lte = jourUTC(fin);
  }
  const seances = await populate(Seance.find(filter)).sort({ date: 1, type: -1 });
  res.json(seances);
};

export const getSemaineType = (_, res) => res.json(SEMAINES_TYPES);

// Génère les séances d'une chorale à partir d'un lundi, sans écraser l'existant
export const generer = async (req, res) => {
  const chorale = SECTIONS.includes(req.body.chorale) ? req.body.chorale : 'Voix';
  if (!organisePlanning(req.user, chorale)) return res.status(403).json({ message: 'Vous n\'organisez pas le planning de cette chorale' });
  const lundi = jourUTC(req.body.debut);
  const semaines = Math.min(Math.max(Number(req.body.semaines) || 1, 1), 8);
  const avecFeries = chorale === 'Voix' && req.body.feries !== false;
  let crees = 0;
  const feries = [];
  for (let w = 0; w < semaines; w++) {
    for (const slot of SEMAINES_TYPES[chorale]) {
      const decalage = slot.jour === 0 ? 6 : slot.jour - 1; // lundi = 0 … dimanche = 6
      const date = new Date(lundi);
      date.setUTCDate(lundi.getUTCDate() + w * 7 + decalage);
      const ferie = avecFeries && slot.type === 'Culte' ? ferieDu(date) : null;
      const r = await Seance.updateOne(
        { date, type: slot.type, section: chorale },
        {
          $setOnInsert: ferie
            ? { heure: slot.jour === 0 ? slot.heure : 'Matin', titre: `${slot.titre} — ${ferie}`, ferie, statut: 'À affecter' }
            : { heure: slot.heure, titre: slot.titre, statut: 'À affecter' }
        },
        { upsert: true }
      );
      if (r.upsertedCount) crees++;
    }
    // Jours fériés hors jours de culte : un culte est ajouté
    if (avecFeries) {
      for (let j = 0; j < 7; j++) {
        const date = new Date(lundi);
        date.setUTCDate(lundi.getUTCDate() + w * 7 + j);
        const ferie = ferieDu(date);
        if (!ferie) continue;
        feries.push(ferie);
        if (JOURS_DE_CULTE.includes(date.getUTCDay())) continue;
        const r = await Seance.updateOne(
          { date, type: 'Culte', section: chorale },
          { $setOnInsert: { heure: '', titre: `Culte — ${ferie}`, ferie, statut: 'À affecter' } },
          { upsert: true }
        );
        if (r.upsertedCount) crees++;
      }
    }
  }
  const nomChorale = chorale === 'Voix' ? 'chorale voix' : 'chorale instrumentale';
  res.json({
    crees,
    feries,
    message: crees
      ? `${crees} séance(s) ajoutée(s) au planning de la ${nomChorale}${feries.length ? ` (jour férié : ${feries.join(', ')})` : ''}`
      : `Le planning de la ${nomChorale} existe déjà pour cette période`
  });
};

/** Applique l'affectation du dirigeant principal (par l'organisateur) */
async function affecter(s, dirigeantId, user) {
  if (!dirigeantId) {
    s.dirigeant = null;
    s.statut = 'À affecter';
    s.reponduLe = undefined;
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
  s.codirigeants = (s.codirigeants || []).filter((c) => idDe(c.user) !== String(d._id));
  // L'organisateur qui s'affecte lui-même n'a pas à se répondre
  s.statut = String(d._id) === user.id ? 'Confirmée' : 'En attente de réponse';
  return d;
}

/** Autres dirigeants de la séance ; renvoie les nouveaux venus à prévenir */
async function affecterCodirigeants(s, ids, user) {
  const voulus = [...new Set((ids || []).map(String))].filter((id) => id && id !== idDe(s.dirigeant));
  const valides = voulus.length ? await User.find({ ...FILTRE_DIRIGEANTS, _id: { $in: voulus }, actif: { $ne: false } }) : [];
  const anciens = new Map((s.codirigeants || []).map((c) => [idDe(c.user), c]));
  s.codirigeants = valides.map((u) => anciens.get(String(u._id)) || {
    user: u._id, reponse: String(u._id) === user.id ? 'Disponible' : 'En attente'
  });
  return valides.filter((u) => !anciens.has(String(u._id)) && String(u._id) !== user.id);
}

async function membreActif(id) {
  if (!id) return null;
  const u = await User.findOne({ _id: id, actif: { $ne: false } }).select('_id');
  if (!u) throw new Error('Membre introuvable');
  return u._id;
}

export const create = async (req, res) => {
  try {
    const { dirigeant, codirigeants, pointeur, publieur, ...reste } = req.body;
    delete reste.compteRendu; delete reste.volontaires; delete reste.statut;
    const section = ['Toute la chorale', ...SECTIONS].includes(reste.section) ? reste.section : 'Voix';
    if (!organisePlanning(req.user, section)) return res.status(403).json({ message: 'Vous n\'organisez pas le planning de cette chorale' });
    const s = new Seance({ ...reste, section, date: jourUTC(req.body.date), statut: 'À affecter' });
    if (!s.ferie) s.ferie = ferieDu(s.date) || undefined;
    s.pointeur = await membreActif(pointeur);
    s.publieur = await membreActif(publieur);
    const d = await affecter(s, dirigeant, req.user);
    const nouveaux = await affecterCodirigeants(s, codirigeants, req.user);
    await s.save();
    const aPrevenir = [...(d && String(d._id) !== req.user.id ? [d] : []), ...nouveaux];
    if (aPrevenir.length) {
      await prevenir(aPrevenir, `Vous êtes affecté : ${formatSeance(s)}`, `${req.user.nom} vous a confié la ${formatSeance(s)}. Merci d'indiquer si vous êtes disponible.`);
    }
    res.status(201).json(await populate(Seance.findById(s._id)));
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: 'Cette séance existe déjà à cette date pour cette chorale' });
    res.status(400).json({ message: err.message });
  }
};

const CHAMPS_ORGANISATION = ['titre', 'heure', 'instrumentalePreste', 'apprenants', 'notes', 'chants'];
const CHAMPS_DIRIGEANT = ['chants', 'notes']; // le dirigeant affecté prépare sa séance

export const update = async (req, res) => {
  try {
    const s = await Seance.findById(req.params.id);
    if (!s) return res.status(404).json({ message: 'Séance introuvable' });
    const organise = organisePlanning(req.user, s.section);
    const dirige = dirigeDeSeance(s, req.user);
    if (!organise && !dirige) {
      return res.status(403).json({ message: 'Seul l\'organisateur du planning ou le dirigeant de la séance peut la modifier' });
    }

    (organise ? CHAMPS_ORGANISATION : CHAMPS_DIRIGEANT).forEach((k) => { if (k in req.body) s[k] = req.body[k]; });
    if (organise && 'date' in req.body) s.date = jourUTC(req.body.date);
    if (organise && 'section' in req.body && req.body.section !== s.section) {
      if (!organisePlanning(req.user, req.body.section)) return res.status(403).json({ message: 'Vous n\'organisez pas le planning de cette chorale' });
      s.section = req.body.section;
    }
    // L'organisateur ou le dirigeant de la séance désigne qui pointe et qui publie les cantiques
    if ('pointeur' in req.body) s.pointeur = await membreActif(req.body.pointeur);
    if ('publieur' in req.body) s.publieur = await membreActif(req.body.publieur);

    let nouveau = null;
    let nouveauxCo = [];
    if (organise && 'dirigeant' in req.body && String(req.body.dirigeant || '') !== idDe(s.dirigeant)) {
      nouveau = await affecter(s, req.body.dirigeant, req.user);
    }
    if (organise && 'codirigeants' in req.body) nouveauxCo = await affecterCodirigeants(s, req.body.codirigeants, req.user);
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
    if (nouveauxCo.length) {
      await messageSysteme(req.user.id, `${nouveauxCo.map((u) => u.nom).join(', ')} dirigera aussi la ${formatSeance(s)}.`, s._id);
      await prevenir(nouveauxCo, `Vous dirigez aussi : ${formatSeance(s)}`,
        `${req.user.nom} vous a confié la ${formatSeance(s)}, avec d'autres dirigeants. Merci d'indiquer dans le planning si vous êtes disponible.`);
    }
    res.json(await populate(Seance.findById(s._id)));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const remove = async (req, res) => {
  const s = await Seance.findById(req.params.id);
  if (!s) return res.status(404).json({ message: 'Séance introuvable' });
  if (!organisePlanning(req.user, s.section)) return res.status(403).json({ message: 'Vous n\'organisez pas le planning de cette chorale' });
  await s.deleteOne();
  res.json({ message: 'Séance supprimée' });
};

// Le dirigeant affecté (principal ou codirigeant) confirme qu'il sera là
export const confirmer = async (req, res) => {
  const s = await Seance.findById(req.params.id);
  if (!s) return res.status(404).json({ message: 'Séance introuvable' });
  if (!dirigeDeSeance(s, req.user)) return res.status(403).json({ message: 'Cette séance ne vous est pas confiée' });
  if (s.statut === 'Annulée') return res.status(400).json({ message: 'Cette séance est annulée' });
  if (estPrincipal(s, req.user)) {
    s.statut = 'Confirmée';
    s.reponduLe = new Date();
  } else {
    s.codirigeants.forEach((c) => { if (idDe(c.user) === req.user.id) c.reponse = 'Disponible'; });
  }
  await s.save();
  res.json(await populate(Seance.findById(s._id)));
};

// Un dirigeant de la séance (ou l'organisateur pour lui) signale qu'il n'est pas disponible
export const indisponible = async (req, res) => {
  const s = await Seance.findById(req.params.id);
  if (!s) return res.status(404).json({ message: 'Séance introuvable' });
  const organise = organisePlanning(req.user, s.section);

  // Codirigeant : il se retire simplement de la séance
  if (estCodirigeant(s, req.user) && !estPrincipal(s, req.user)) {
    s.codirigeants = s.codirigeants.filter((c) => idDe(c.user) !== req.user.id);
    await s.save();
    const texte = `${req.user.nom} ne pourra pas diriger avec les autres la ${formatSeance(s)}${req.body.motif ? ` (${req.body.motif})` : ''}.`;
    await messageSysteme(req.user.id, texte, s._id);
    await prevenir(await organisateurs(req.user.id), `Indisponibilité : ${formatSeance(s)}`, texte);
    return res.json(await populate(Seance.findById(s._id)));
  }

  if (!s.dirigeant) return res.status(400).json({ message: 'Aucun dirigeant n\'est affecté à cette séance' });
  const pourLui = estPrincipal(s, req.user);
  if (!pourLui && !organise) {
    return res.status(403).json({ message: 'Seul le dirigeant affecté peut signaler son indisponibilité' });
  }
  const absent = await User.findById(s.dirigeant);
  s.dirigeantInitial = s.dirigeant;
  // Un codirigeant disponible prend la place du dirigeant principal
  const relais = (s.codirigeants || []).find((c) => c.reponse === 'Disponible');
  if (relais) {
    s.dirigeant = relais.user;
    s.codirigeants = s.codirigeants.filter((c) => idDe(c.user) !== idDe(relais.user));
    s.statut = 'Confirmée';
  } else {
    s.dirigeant = null;
    s.statut = 'Remplaçant à désigner';
  }
  s.motifIndisponibilite = req.body.motif || '';
  s.reponduLe = new Date();
  s.volontaires = [];
  await s.save();

  const qui = pourLui ? req.user.nom : absent?.nom || 'Le dirigeant prévu';
  const texte = `${qui} n'est pas disponible pour la ${formatSeance(s)}`
    + (s.motifIndisponibilite ? ` (${s.motifIndisponibilite})` : '')
    + (relais ? '. Les autres dirigeants de la séance la conduiront.' : '. Les dirigeants disponibles peuvent le signaler ; l\'organisateur désignera le remplaçant.');
  await messageSysteme(req.user.id, texte, s._id);

  const destinataires = await User.find({ role: { $in: ['admin', ...ROLES_DIRIGEANTS] }, _id: { $nin: [req.user.id, s.dirigeantInitial] }, actif: { $ne: false } });
  await prevenir(destinataires, `${relais ? 'Indisponibilité' : 'Remplaçant à désigner'} : ${formatSeance(s)}`, texte);

  res.json(await populate(Seance.findById(s._id)));
};

// Un autre dirigeant signale qu'il est disponible pour remplacer (l'organisateur décide)
export const volontaire = async (req, res) => {
  const s = await Seance.findById(req.params.id);
  if (!s) return res.status(404).json({ message: 'Séance introuvable' });
  if (!['Remplaçant à désigner', 'À affecter'].includes(s.statut)) {
    return res.status(400).json({ message: 'Cette séance a déjà un dirigeant' });
  }
  if (idDe(s.dirigeantInitial) === req.user.id) {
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
    User.find({ ...FILTRE_DIRIGEANTS, actif: { $ne: false } }).select('nom role telephone email aussiDirigeant choristeId delegations')
      .populate('choristeId', 'nom prenom genre pupitre instrument telephone email').sort({ nom: 1 }),
    Seance.find({ date: { $gte: debut, $lte: fin }, statut: { $ne: 'Annulée' } })
      .select('date type titre section dirigeant codirigeants dirigeantInitial statut volontaires'),
    // Séances réellement conduites (d'après les listes de présence des 30 derniers jours)
    Presence.aggregate([
      { $match: { date: { $gte: ilYa30 } } },
      { $unwind: '$dirigeants' },
      { $group: { _id: '$dirigeants', n: { $sum: 1 } } }
    ])
  ]);
  const conduitesPar = Object.fromEntries(conduites.map((c) => [String(c._id), c.n]));
  const lignes = dirigeants.map((d) => {
    const id = String(d._id);
    const miennes = seances.filter((s) => idDe(s.dirigeant) === id || (s.codirigeants || []).some((c) => idDe(c.user) === id));
    return {
      dirigeant: d,
      total: miennes.length,
      confirmees: miennes.filter((s) => (idDe(s.dirigeant) === id
        ? s.statut === 'Confirmée'
        : s.codirigeants.some((c) => idDe(c.user) === id && c.reponse === 'Disponible'))).length,
      enAttente: miennes.filter((s) => (idDe(s.dirigeant) === id
        ? s.statut === 'En attente de réponse'
        : s.codirigeants.some((c) => idDe(c.user) === id && c.reponse === 'En attente'))).length,
      indisponibilites: seances.filter((s) => idDe(s.dirigeantInitial) === id && s.statut === 'Remplaçant à désigner').length,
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
/* Après la séance : cantiques chantés ou joués, et qui les a dirigés  */
/* ------------------------------------------------------------------ */

const GENRE_COURT = { 'Frère': 'Fr.', 'Sœur': 'Sr.' };
/** « Fr. Prénom Nom » d'après la fiche liée au compte, sinon le nom du compte */
const nomDirigeant = (u) => {
  const c = u?.choristeId;
  if (c && typeof c === 'object' && c.nom) return [GENRE_COURT[c.genre], c.prenom, c.nom].filter(Boolean).join(' ');
  return u?.nom || '';
};
/** Cantique du répertoire : le titre, puis son numéro en dernière position */
const titreMorceau = (m) => (m.chant ? [m.chant.titre, m.chant.numero].filter(Boolean).join(' ') : m.titre);
/** Cantiques regroupés par dirigeant, chacun avec sa propre numérotation */
const texteCantiques = (cr) => {
  const tous = [...(cr.dirigeants || []).map(nomDirigeant), ...(cr.dirigeantsExternes || [])].filter(Boolean);
  const seul = tous.length === 1 ? tous[0] : '';
  const groupes = new Map();
  (cr.morceaux || []).forEach((m) => {
    const qui = (m.dirigeant ? nomDirigeant(m.dirigeant) : m.dirigeantExterne) || seul;
    if (!groupes.has(qui)) groupes.set(qui, []);
    groupes.get(qui).push(titreMorceau(m));
  });
  const liste = [...groupes].sort(([a], [b]) => Number(!a) - Number(!b));
  return liste.map(([qui, l]) => {
    const lignes = l.map((t, i) => `${i + 1}. ${t}`).join('\n');
    if (!qui) return liste.length > 1 ? `Dirigeant non précisé\n${lignes}` : lignes;
    return `Dirigé par ${qui}\n${lignes}`;
  }).join('\n\n');
};
export const motCantiques = (section) => (section === 'Instrumentale' ? 'Cantiques joués' : 'Cantiques chantés');
const CANAL_DE_SECTION = { Voix: 'voix', Instrumentale: 'instrumentale', 'Toute la chorale': 'general' };

/** Peut publier la liste de cette séance : dirigeants, gestionnaire de cette chorale, ou publieur désigné */
export function publieSeance(user, s) {
  if (idDe(s.publieur) === user.id) return true;
  if (!peut(user, 'seances.publier')) return false;
  if (estDirigeant(user) || user.role === 'admin') return true;
  const gerees = sectionsPartitions(user);
  return s.section === 'Toute la chorale' ? gerees.length > 0 : gerees.includes(s.section);
}

/**
 * Comptes rendus publiés (les plus récents d'abord) et les séances passées
 * qui attendent encore leur liste, pour qui peut la publier.
 */
export const comptesRendus = async (req, res) => {
  const limite = Math.min(Number(req.query.limite) || 40, 200);
  const visibles = filtreChorales(req.user, req.query.chorale);
  const publies = await populate(Seance.find({ ...visibles, 'compteRendu.publieLe': { $ne: null } }))
    .sort({ date: -1, type: 1 }).limit(limite);
  const depuis = new Date(aujourdhui().getTime() - 21 * 86400000);
  const candidates = await populate(Seance.find({
    ...visibles,
    date: { $gte: depuis, $lte: aujourdhui() },
    statut: { $ne: 'Annulée' },
    'compteRendu.publieLe': null
  })).sort({ date: -1, type: 1 });
  const aPublier = candidates.filter((s) => publieSeance(req.user, s));
  // Les dirigeants notés sur la liste de présence sont les plus fiables
  const presences = await Presence.find({ seance: { $in: aPublier.map((x) => x._id) } })
    .select('seance dirigeants dirigeantsExternes').populate('dirigeants', 'nom role').lean();
  res.json({
    publies,
    aPublier: aPublier.map((x) => {
      const p = presences.find((y) => String(y.seance) === String(x._id));
      return { ...x.toObject(), dirigeantsPresence: p?.dirigeants || [], dirigeantsExternesPresence: p?.dirigeantsExternes || [] };
    })
  });
};

export const publierCompteRendu = async (req, res) => {
  try {
    const s = await Seance.findById(req.params.id);
    if (!s) return res.status(404).json({ message: 'Séance introuvable' });
    if (!publieSeance(req.user, s)) return res.status(403).json({ message: 'Vous n\'êtes pas chargé de publier les cantiques de cette séance' });
    if (s.date > aujourdhui()) return res.status(400).json({ message: 'La séance n\'a pas encore eu lieu' });
    const b = req.body;

    // Dirigeants valides (comptes dirigeants)
    const idsDemandes = [...new Set([...(b.dirigeants || []), ...(b.morceaux || []).map((m) => m.dirigeant)].filter(Boolean).map(String))];
    const valides = idsDemandes.length ? await User.find({ ...FILTRE_DIRIGEANTS, _id: { $in: idsDemandes } }).select('_id') : [];
    const ok = new Set(valides.map((u) => String(u._id)));
    if (idsDemandes.some((id) => !ok.has(id))) return res.status(400).json({ message: 'Un des dirigeants choisis n\'est pas un dirigeant' });

    const morceaux = (b.morceaux || []).map((m) => ({
      chant: m.chant || undefined,
      titre: m.chant ? undefined : String(m.titre || '').trim(),
      dirigeant: m.dirigeant || undefined,
      dirigeantExterne: m.dirigeant ? undefined : String(m.dirigeantExterne || '').trim() || undefined
    })).filter((m) => m.chant || m.titre);
    if (!morceaux.length) return res.status(400).json({ message: 'Indiquez au moins un cantique' });

    const externes = [...new Set([...(b.dirigeantsExternes || []), ...morceaux.map((m) => m.dirigeantExterne)]
      .map((x) => String(x || '').trim()).filter(Boolean))];
    const premiere = !s.compteRendu?.publieLe;
    s.compteRendu = {
      morceaux,
      dirigeants: [...ok],
      dirigeantsExternes: externes,
      remarques: String(b.remarques || '').trim(),
      publiePar: req.user.id,
      publieLe: premiere ? new Date() : s.compteRendu.publieLe
    };
    await s.save();
    const complet = await populate(Seance.findById(s._id));

    // Annonce dans la discussion de la chorale concernée, à la première publication
    if (premiere) {
      const cr = complet.compteRendu;
      const texte = `🎵 ${motCantiques(s.section)} — ${formatSeance(complet)}\n\n${texteCantiques(cr)}`;
      await Message.create({ canal: CANAL_DE_SECTION[s.section] || 'general', auteur: req.user.id, texte, seance: s._id, systeme: true }).catch(() => {});
    }
    res.json(complet);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const retirerCompteRendu = async (req, res) => {
  const s = await Seance.findById(req.params.id);
  if (!s) return res.status(404).json({ message: 'Séance introuvable' });
  if (!publieSeance(req.user, s)) return res.status(403).json({ message: 'Action non autorisée' });
  s.compteRendu = undefined;
  await s.save();
  res.json(await populate(Seance.findById(s._id)));
};

/** Séance visible par cet utilisateur ? (utilisé par d'autres contrôleurs) */
export const seanceVisible = (user, s) => concerneSection(user.choralesConcernees || SECTIONS, s.section);
