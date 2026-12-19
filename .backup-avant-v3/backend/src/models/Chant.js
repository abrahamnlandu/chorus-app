import mongoose from 'mongoose';

const partitionSchema = new mongoose.Schema({
  titre: String,
  url: { type: String, required: true },
  filename: String,
  taille: Number,
  pupitre: { type: String, enum: ['Tous', 'Soprano', 'Alto', 'Tenor', 'Basse', 'Instruments'], default: 'Tous' },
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
  partitions: [partitionSchema], // fichiers PDF
  liensAudio: [String],
  liensVideo: [String],
  duree: Number, // en minutes
  difficultes: { type: String, enum: ['Facile', 'Moyen', 'Difficile'], default: 'Moyen' },
  maitrise: { type: Number, min: 0, max: 100, default: 0 },
  actif: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model('Chant', chantSchema);
