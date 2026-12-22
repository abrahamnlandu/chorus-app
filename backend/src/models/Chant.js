import mongoose from 'mongoose';
import { FORMATS } from './Recueil.js';

/**
 * Une partition d'un cantique : sa place dans le classement (format, recueil, numéro,
 * emplacement) et, si elle a été numérisée, son fichier PDF.
 */
const partitionSchema = new mongoose.Schema({
  titre: String,
  format: { type: String, enum: FORMATS, default: 'Partition libre' },
  chorale: { type: String, enum: ['Voix', 'Instrumentale'], default: 'Voix' }, // classement de quelle chorale
  recueil: { type: mongoose.Schema.Types.ObjectId, ref: 'Recueil' },
  numero: String,      // numéro ou page dans le recueil
  emplacement: String, // partitions libres : classeur, chemise, tiroir…
  exemplaires: Number, // copies papier disponibles
  pupitre: { type: String, enum: ['Tous', 'Soprano', 'Alto', 'Tenor', 'Basse', 'Instruments'], default: 'Tous' },
  url: String,         // fichier PDF (facultatif : une partition peut n'exister qu'en papier)
  filename: String,
  taille: Number,
  ajoutePar: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

const chantSchema = new mongoose.Schema({
  titre: { type: String, required: true },
  numero: String, // numéro dans le recueil de cantiques
  compositeur: String,
  auteur: String,
  tonalite: String,
  langue: String,
  categorie: { type: String, enum: ['Entrée', 'Offertoire', 'Communion', 'Sortie', 'Louange', 'Adoration', 'Autre'], default: 'Autre' },
  paroles: String,
  partitions: [partitionSchema],
  liensAudio: [String],
  liensVideo: [String],
  duree: Number, // en minutes
  difficultes: { type: String, enum: ['Facile', 'Moyen', 'Difficile'], default: 'Moyen' },
  maitrise: { type: Number, min: 0, max: 100, default: 0 },
  actif: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model('Chant', chantSchema);
