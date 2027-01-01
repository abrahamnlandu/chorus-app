import mongoose from 'mongoose';
import Seance from '../models/Seance.js';
import { peut } from '../config/permissions.js';
import Choriste, { normaliserSections, FONCTIONS_DIRIGEANTS } from '../models/Choriste.js';

export const getAll = async (req, res) => {
  const { pupitre, actif, section } = req.query;
  const filter = {};
  if (pupitre) filter.pupitre = pupitre;
  if (section) filter.sections = section; // membres de cette chorale (y compris ceux des deux)
  if (actif !== undefined) filter.actif = actif === 'true';
  const choristes = await Choriste.find(filter).sort({ nom: 1 });
  res.json(choristes);
};

export const getOne = async (req, res) => {
  const c = await Choriste.findById(req.params.id);
  if (!c) return res.status(404).json({ message: 'Choriste introuvable' });
  res.json(c);
};

const CHAMPS = ['nom', 'prenom', 'genre', 'sections', 'apprentissage', 'pupitre', 'instrument', 'etatCivil', 'fonction',
  'telephone', 'email', 'dateNaissance', 'adresse', 'actif', 'dateAdhesion', 'notes', 'photo'];

const nettoyer = (body) => {
  const data = {};
  CHAMPS.forEach((k) => { if (k in body) data[k] = body[k]; });
  if (!data.sections && body.section) data.sections = [body.section]; // ancien format
  if (data.dateNaissance === '') data.dateNaissance = null;
  return normaliserSections(data);
};

// Sans la chorale voix, le pupitre n'a pas de sens : on le retire
const appliquer = (c, data) => {
  Object.assign(c, data);
  if (!c.pupitre || !(c.sections || []).includes('Voix')) c.pupitre = undefined;
};

export const create = async (req, res) => {
  try {
    const c = new Choriste();
    appliquer(c, nettoyer(req.body));
    await c.save();
    res.status(201).json(c);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const update = async (req, res) => {
  try {
    const c = await Choriste.findById(req.params.id);
    if (!c) return res.status(404).json({ message: 'Choriste introuvable' });
    appliquer(c, nettoyer(req.body));
    await c.save();
    res.json(c);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const remove = async (req, res) => {
  await Choriste.findByIdAndDelete(req.params.id);
  res.json({ message: 'Choriste supprimé' });
};

/**
 * Liste d'appel (champs utiles au pointage) : pour qui fait la liste de présence,
 * y compris le pointeur désigné d'une séance.
 */
export const appel = async (req, res) => {
  let autorise = peut(req.user, 'presences.pointer') || peut(req.user, 'choristes.voir');
  if (!autorise && req.query.seance && mongoose.isValidObjectId(req.query.seance)) {
    const s = await Seance.findById(req.query.seance).select('pointeur');
    autorise = String(s?.pointeur || '') === req.user.id;
  }
  if (!autorise) return res.status(403).json({ message: 'Vous ne faites pas la liste de présence' });
  // Les dirigeants ne sont pas pointés : seuls ceux qui ont conduit la séance sont notés
  const filter = { actif: true, fonction: { $nin: FONCTIONS_DIRIGEANTS } };
  if (['Voix', 'Instrumentale'].includes(req.query.section)) filter.sections = req.query.section;
  res.json(await Choriste.find(filter).select('nom prenom genre pupitre sections apprentissage instrument fonction actif').sort({ nom: 1 }));
};
