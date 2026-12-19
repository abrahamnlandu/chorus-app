import mongoose from 'mongoose';

const chantSchema = new mongoose.Schema({
  titre: { type: String, required: true },
  compositeur: String,
  auteur: String,
  tonalite: String,
  categorie: { type: String, enum: ['Entrée', 'Offertoire', 'Communion', 'Sortie', 'Louange', 'Adoration', 'Autre'], default: 'Autre' },
  paroles: String,
  liensAudio: [String],
  liensVideo: [String],
  duree: Number, // en minutes
  difficultes: { type: String, enum: ['Facile', 'Moyen', 'Difficile'], default: 'Moyen' },
  maitrise: { type: Number, min: 0, max: 100, default: 0 },
  actif: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model('Chant', chantSchema);