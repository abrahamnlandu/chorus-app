import DemandePartition from '../models/DemandePartition.js';
import User from '../models/User.js';
import { sendMail } from '../config/mailer.js';
import { peut, choralesGerees } from '../config/permissions.js';

const populate = (q) => q
  .populate('de', 'nom role telephone')
  .populate('a', 'nom role telephone')
  .populate({ path: 'chants', select: 'titre numero tonalite partitions', populate: { path: 'partitions.recueil', select: 'nom format' } })
  .populate('echanges.auteur', 'nom role');

const id = (x) => String(x?._id || x || '');
const superviseur = (user) => ['admin', 'responsable'].includes(user.role);

const peutVoir = (d, user) => superviseur(user) || id(d.de) === user.id || id(d.a) === user.id;
const estDestinataire = (d, user) => id(d.a) === user.id || user.role === 'admin';

export const getAll = async (req, res) => {
  const filter = superviseur(req.user) ? {} : { $or: [{ de: req.user.id }, { a: req.user.id }] };
  const demandes = await populate(DemandePartition.find(filter)).sort({ pourLe: 1, createdAt: -1 });
  res.json(demandes);
};

export const getOne = async (req, res) => {
  const d = await populate(DemandePartition.findById(req.params.id));
  if (!d) return res.status(404).json({ message: 'Demande introuvable' });
  if (!peutVoir(d, req.user)) return res.status(403).json({ message: 'Accès refusé' });
  // Le destinataire qui ouvre la demande la marque comme lue
  if (id(d.a) === req.user.id && d.statut === 'Envoyée') {
    d.statut = 'Lue';
    await d.save();
  }
  res.json(d);
};

export const create = async (req, res) => {
  try {
    const { objet, pourLe, chants, message, a, seance, format, exemplaires } = req.body;
    const chorale = req.body.chorale === 'Instrumentale' ? 'Instrumentale' : 'Voix';
    if (!chants?.length) return res.status(400).json({ message: 'Choisissez au moins un cantique' });
    const destinataire = await User.findOne({ _id: a, actif: { $ne: false } });
    if (!destinataire || !peut(destinataire, 'demandes.traiter')) {
      return res.status(400).json({ message: 'Le destinataire doit être un gestionnaire des partitions' });
    }
    if (destinataire.role === 'partitions' && !choralesGerees(destinataire).includes(chorale)) {
      return res.status(400).json({ message: `${destinataire.nom} gère les partitions de l'autre chorale` });
    }

    const d = await DemandePartition.create({
      objet, pourLe: new Date(`${String(pourLe).slice(0, 10)}T00:00:00.000Z`),
      chants, message, a, seance: seance || undefined, de: req.user.id,
      format: format || 'Indifférent',
      chorale,
      exemplaires: exemplaires ? Number(exemplaires) : undefined
    });
    const complete = await populate(DemandePartition.findById(d._id));

    if (destinataire.email) {
      const liste = complete.chants.map((c) => `<li>${c.numero ? `n° ${c.numero} — ` : ''}${c.titre}</li>`).join('');
      const details = [complete.format !== 'Indifférent' && `Format : ${complete.format}`, complete.exemplaires && `${complete.exemplaires} exemplaire(s)`].filter(Boolean).join(' · ');
      await sendMail({
        to: destinataire.email,
        subject: `[Chorus] Partitions à préparer : ${objet}`,
        html: `<p>Bonjour ${destinataire.nom},</p>
          <p>${req.user.nom} vous demande de préparer les partitions suivantes pour le
          ${complete.pourLe.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })} :</p>
          <ul>${liste}</ul>${details ? `<p>${details}</p>` : ''}${message ? `<p><em>${message}</em></p>` : ''}`
      }).catch(() => {});
    }
    res.status(201).json(complete);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const changerStatut = async (req, res) => {
  const d = await DemandePartition.findById(req.params.id);
  if (!d) return res.status(404).json({ message: 'Demande introuvable' });
  if (!estDestinataire(d, req.user)) return res.status(403).json({ message: 'Seul le gestionnaire destinataire fait avancer la demande' });
  d.statut = req.body.statut;
  if (d.statut === 'Prête') d.chantsPrets = d.chants;
  await d.save();
  res.json(await populate(DemandePartition.findById(d._id)));
};

/** Le gestionnaire coche les cantiques au fur et à mesure qu'ils sont prêts */
export const basculerChantPret = async (req, res) => {
  const d = await DemandePartition.findById(req.params.id);
  if (!d) return res.status(404).json({ message: 'Demande introuvable' });
  if (!estDestinataire(d, req.user)) return res.status(403).json({ message: 'Accès refusé' });
  const cid = req.params.chantId;
  if (!d.chants.some((c) => String(c) === cid)) return res.status(400).json({ message: 'Ce cantique ne fait pas partie de la demande' });
  const pret = d.chantsPrets.some((c) => String(c) === cid);
  d.chantsPrets = pret ? d.chantsPrets.filter((c) => String(c) !== cid) : [...d.chantsPrets, cid];
  if (d.chantsPrets.length === d.chants.length) d.statut = 'Prête';
  else if (['Envoyée', 'Lue', 'Prête'].includes(d.statut)) d.statut = 'En préparation';
  await d.save();
  res.json(await populate(DemandePartition.findById(d._id)));
};

export const repondre = async (req, res) => {
  const d = await DemandePartition.findById(req.params.id);
  if (!d) return res.status(404).json({ message: 'Demande introuvable' });
  if (!peutVoir(d, req.user)) return res.status(403).json({ message: 'Accès refusé' });
  const texte = String(req.body.texte || '').trim();
  if (!texte) return res.status(400).json({ message: 'Message vide' });
  d.echanges.push({ auteur: req.user.id, texte });
  await d.save();
  res.json(await populate(DemandePartition.findById(d._id)));
};

export const remove = async (req, res) => {
  const d = await DemandePartition.findById(req.params.id);
  if (!d) return res.status(404).json({ message: 'Demande introuvable' });
  if (id(d.de) !== req.user.id && !superviseur(req.user)) {
    return res.status(403).json({ message: 'Seul l\'auteur de la demande peut la supprimer' });
  }
  await d.deleteOne();
  res.json({ message: 'Demande supprimée' });
};
