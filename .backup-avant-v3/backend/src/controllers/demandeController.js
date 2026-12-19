import DemandePartition from '../models/DemandePartition.js';
import User from '../models/User.js';
import { sendMail } from '../config/mailer.js';

const populate = (q) => q
  .populate('de', 'nom role telephone')
  .populate('a', 'nom role telephone')
  .populate('chants', 'titre numero tonalite partitions')
  .populate('echanges.auteur', 'nom role');

const peutVoir = (d, user) =>
  user.role === 'admin' || String(d.de._id || d.de) === user.id || String(d.a._id || d.a) === user.id;

export const getAll = async (req, res) => {
  const filter = {};
  if (req.user.role === 'partitions') filter.a = req.user.id;
  else if (req.user.role !== 'admin') filter.$or = [{ de: req.user.id }, { a: req.user.id }];
  const demandes = await populate(DemandePartition.find(filter)).sort({ pourLe: 1, createdAt: -1 });
  res.json(demandes);
};

export const getOne = async (req, res) => {
  const d = await populate(DemandePartition.findById(req.params.id));
  if (!d) return res.status(404).json({ message: 'Demande introuvable' });
  if (!peutVoir(d, req.user)) return res.status(403).json({ message: 'Accès refusé' });
  // Le destinataire qui ouvre la demande la marque comme lue
  if (String(d.a._id) === req.user.id && d.statut === 'Envoyée') {
    d.statut = 'Lue';
    await d.save();
  }
  res.json(d);
};

export const create = async (req, res) => {
  try {
    const { objet, pourLe, chants, message, a, seance } = req.body;
    if (!chants?.length) return res.status(400).json({ message: 'Choisissez au moins un cantique' });
    const destinataire = await User.findById(a);
    if (!destinataire) return res.status(400).json({ message: 'Destinataire introuvable' });

    const d = await DemandePartition.create({
      objet, pourLe: new Date(`${String(pourLe).slice(0, 10)}T00:00:00.000Z`),
      chants, message, a, seance: seance || undefined, de: req.user.id
    });
    const complete = await populate(DemandePartition.findById(d._id));

    if (destinataire.email) {
      const liste = complete.chants.map((c) => `<li>${c.numero ? `n° ${c.numero} — ` : ''}${c.titre}</li>`).join('');
      await sendMail({
        to: destinataire.email,
        subject: `[Chorus] Cantiques à préparer : ${objet}`,
        html: `<p>Bonjour ${destinataire.nom},</p>
          <p>${req.user.nom} vous demande de préparer les partitions suivantes pour le
          ${complete.pourLe.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })} :</p>
          <ul>${liste}</ul>${message ? `<p><em>${message}</em></p>` : ''}`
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
  if (!peutVoir(d, req.user)) return res.status(403).json({ message: 'Accès refusé' });
  d.statut = req.body.statut;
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
  if (String(d.de) !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Seul l\'auteur de la demande peut la supprimer' });
  }
  await d.deleteOne();
  res.json({ message: 'Demande supprimée' });
};
