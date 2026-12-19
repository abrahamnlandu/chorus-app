import Cotisation from '../models/Cotisation.js';
import Choriste from '../models/Choriste.js';

export const getAll = async (req, res) => {
  const { mois, statut, choriste } = req.query;
  const filter = {};
  if (mois) filter.mois = mois;
  if (statut) filter.statut = statut;
  if (choriste) filter.choriste = choriste;

  const cotisations = await Cotisation.find(filter)
    .populate('choriste', 'nom prenom genre pupitre')
    .sort({ annee: -1, mois: -1 });
  res.json(cotisations);
};

export const getOne = async (req, res) => {
  const c = await Cotisation.findById(req.params.id).populate('choriste');
  if (!c) return res.status(404).json({ message: 'Cotisation introuvable' });
  res.json(c);
};

export const create = async (req, res) => {
  try {
    const cotisation = await Cotisation.create({ ...req.body, enregistrePar: req.user.id });
    res.status(201).json(cotisation);
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: 'Cotisation déjà enregistrée pour ce mois' });
    res.status(500).json({ message: err.message });
  }
};

export const update = async (req, res) => {
  const c = await Cotisation.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(c);
};

export const remove = async (req, res) => {
  await Cotisation.findByIdAndDelete(req.params.id);
  res.json({ message: 'Cotisation supprimée' });
};

// Marquer comme payé rapidement
export const marquerPaye = async (req, res) => {
  const c = await Cotisation.findByIdAndUpdate(req.params.id, {
    statut: 'Payé',
    datePaiement: new Date(),
    modePaiement: req.body.modePaiement || 'Espèces'
  }, { new: true });
  res.json(c);
};

// Générer les cotisations du mois pour tous les choristes actifs
export const genererMois = async (req, res) => {
  try {
    const { mois, annee, montant } = req.body;
    const devise = ['CDF', 'USD'].includes(req.body.devise) ? req.body.devise : 'CDF';
    const choristes = await Choriste.find({ actif: true });
    const created = [];
    const skipped = [];
    
    for (const c of choristes) {
      try {
        const existing = await Cotisation.findOne({ choriste: c._id, mois });
        if (existing) { skipped.push(c.nom); continue; }
        const cot = await Cotisation.create({
          choriste: c._id,
          montant,
          devise,
          mois,
          annee,
          statut: 'En attente',
          enregistrePar: req.user.id
        });
        created.push(cot);
      } catch (err) {
        skipped.push(c.nom);
      }
    }
    res.json({ created: created.length, skipped: skipped.length, message: `${created.length} cotisation(s) créée(s)` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Statistiques
export const stats = async (req, res) => {
  const { mois, annee } = req.query;
  const filter = {};
  if (mois) filter.mois = mois;
  if (annee) filter.annee = Number(annee);

  const all = await Cotisation.find(filter);
  const enRetard = all.filter((c) => c.statut === 'En retard').length;
  const payes = all.filter((c) => c.statut === 'Payé').length;
  const enAttente = all.filter((c) => c.statut === 'En attente').length;

  // Les montants ne sont jamais additionnés entre devises : totaux séparés CDF / USD
  const parDevise = {};
  for (const devise of ['CDF', 'USD']) {
    const list = all.filter((c) => (c.devise || 'CDF') === devise);
    const attendu = list.reduce((s, c) => s + c.montant, 0);
    const recu = list.filter((c) => c.statut === 'Payé').reduce((s, c) => s + c.montant, 0);
    parDevise[devise] = {
      attendu,
      recu,
      restant: attendu - recu,
      taux: attendu ? Math.round((recu / attendu) * 100) : 0,
      nombre: list.length
    };
  }

  res.json({
    parDevise,
    // Taux global basé sur le nombre de cotisations payées (indépendant de la devise)
    tauxRecouvrement: all.length ? Math.round((payes / all.length) * 100) : 0,
    nombreTotal: all.length,
    nombrePayes: payes,
    nombreEnAttente: enAttente,
    nombreEnRetard: enRetard
  });
};