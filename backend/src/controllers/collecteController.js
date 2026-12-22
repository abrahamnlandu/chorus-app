import mongoose from 'mongoose';
import Collecte, { DEVISES, MODES } from '../models/Collecte.js';
import { peut } from '../config/permissions.js';

const populate = (q) => q
  .populate('beneficiaire', 'nom prenom genre pupitre instrument')
  .populate('demandeePar', 'nom role')
  .populate('contributions.choriste', 'nom prenom genre')
  .populate('contributions.enregistrePar', 'nom')
  .populate('remise.par', 'nom');

const totaux = (c) => Object.fromEntries(DEVISES.map((d) => [d, c.contributions.filter((x) => x.devise === d).reduce((s, x) => s + x.montant, 0)]));
const gere = (user, c) => peut(user, 'collectes.gerer') || String(c.demandeePar?._id || c.demandeePar) === user.id;

/**
 * Ce que chacun voit :
 *  - dirigeants : tout ;
 *  - membres : la collecte, les totaux et leurs propres dons ; le bénéficiaire s'il n'est pas discret.
 */
function vue(user, c) {
  const o = c.toObject();
  o.totaux = totaux(c);
  o.nombreDons = c.contributions.length;
  o.gerable = gere(user, c);
  if (peut(user, 'collectes.ouvrir')) return o;
  if (o.beneficiaireMasque) { delete o.beneficiaire; delete o.beneficiaireLibre; }
  o.contributions = o.contributions.filter((x) => user.choristeId && String(x.choriste?._id || x.choriste) === user.choristeId);
  return o;
}

export const getAll = async (req, res) => {
  const collectes = await populate(Collecte.find()).sort({ statut: 1, createdAt: -1 });
  res.json(collectes.map((c) => vue(req.user, c)));
};

export const getOne = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Collecte introuvable' });
  const c = await populate(Collecte.findById(req.params.id));
  if (!c) return res.status(404).json({ message: 'Collecte introuvable' });
  res.json(vue(req.user, c));
};

const lire = (b) => ({
  titre: b.titre,
  motif: b.motif,
  beneficiaire: b.beneficiaire || null,
  beneficiaireLibre: b.beneficiaire ? '' : String(b.beneficiaireLibre || '').trim(),
  beneficiaireMasque: !!b.beneficiaireMasque,
  objectif: b.objectif?.montant ? { montant: Number(b.objectif.montant), devise: DEVISES.includes(b.objectif.devise) ? b.objectif.devise : 'CDF' } : undefined,
  dateLimite: b.dateLimite || null
});

export const create = async (req, res) => {
  try {
    const c = await Collecte.create({ ...lire(req.body), demandeePar: req.user.id });
    res.status(201).json(vue(req.user, await populate(Collecte.findById(c._id))));
  } catch (err) { res.status(400).json({ message: err.message }); }
};

async function chargerGerable(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) { res.status(404).json({ message: 'Collecte introuvable' }); return null; }
  const c = await Collecte.findById(req.params.id);
  if (!c) { res.status(404).json({ message: 'Collecte introuvable' }); return null; }
  if (!gere(req.user, c)) { res.status(403).json({ message: 'Seuls le dirigeant qui a ouvert la collecte et le responsable la gèrent' }); return null; }
  return c;
}

export const update = async (req, res) => {
  try {
    const c = await chargerGerable(req, res);
    if (!c) return;
    Object.assign(c, lire({ ...c.toObject(), ...req.body }));
    if (['Ouverte', 'Clôturée', 'Remise'].includes(req.body.statut)) {
      c.statut = req.body.statut;
      if (c.statut === 'Remise') c.remise = { date: req.body.remise?.date || new Date(), note: req.body.remise?.note || '', par: req.user.id };
    }
    await c.save();
    res.json(vue(req.user, await populate(Collecte.findById(c._id))));
  } catch (err) { res.status(400).json({ message: err.message }); }
};

export const remove = async (req, res) => {
  const c = await chargerGerable(req, res);
  if (!c) return;
  await c.deleteOne();
  res.json({ message: 'Collecte supprimée' });
};

export const ajouterDon = async (req, res) => {
  try {
    const c = await chargerGerable(req, res);
    if (!c) return;
    if (c.statut !== 'Ouverte') return res.status(400).json({ message: 'Cette collecte est clôturée' });
    const b = req.body;
    const montant = Number(b.montant);
    if (!(montant > 0)) return res.status(400).json({ message: 'Indiquez un montant' });
    if (!b.choriste && !String(b.nomLibre || '').trim() && !b.anonyme) return res.status(400).json({ message: 'Indiquez le donateur, ou cochez « anonyme »' });
    c.contributions.push({
      choriste: b.choriste || undefined,
      nomLibre: b.choriste ? undefined : String(b.nomLibre || '').trim(),
      anonyme: !!b.anonyme,
      montant,
      devise: DEVISES.includes(b.devise) ? b.devise : 'CDF',
      mode: MODES.includes(b.mode) ? b.mode : 'Espèces',
      date: b.date || new Date(),
      enregistrePar: req.user.id
    });
    await c.save();
    res.status(201).json(vue(req.user, await populate(Collecte.findById(c._id))));
  } catch (err) { res.status(400).json({ message: err.message }); }
};

export const retirerDon = async (req, res) => {
  const c = await chargerGerable(req, res);
  if (!c) return;
  c.contributions = c.contributions.filter((x) => String(x._id) !== req.params.donId);
  await c.save();
  res.json(vue(req.user, await populate(Collecte.findById(c._id))));
};
