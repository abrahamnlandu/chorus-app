import mongoose from 'mongoose';
import { FORMATS } from './Recueil.js';

/** Liste de cantiques transmise par un dirigeant au gestionnaire des partitions */
const demandeSchema = new mongoose.Schema({
  objet: { type: String, required: true },
  pourLe: { type: Date, required: true },
  seance: { type: mongoose.Schema.Types.ObjectId, ref: 'Seance' },
  chants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Chant' }],
  format: { type: String, enum: [...FORMATS, 'Indifférent'], default: 'Indifférent' }, // format souhaité
  chorale: { type: String, enum: ['Voix', 'Instrumentale'], default: 'Voix' },        // partitions de quelle chorale
  exemplaires: Number,  // nombre de copies souhaitées
  chantsPrets: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Chant' }], // cochés par le gestionnaire
  message: String,
  de: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  a: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  statut: { type: String, enum: ['Envoyée', 'Lue', 'En préparation', 'Prête'], default: 'Envoyée' },
  echanges: [{
    auteur: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    texte: String,
    date: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

export default mongoose.model('DemandePartition', demandeSchema);
