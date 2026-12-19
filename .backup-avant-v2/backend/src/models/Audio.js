import mongoose from 'mongoose';

const audioSchema = new mongoose.Schema({
  titre: { type: String, required: true },
  chantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chant' },
  type: { type: String, enum: ['Répétition', 'Enregistrement', 'Accompagnement', 'Instrumental', 'Autre'], default: 'Répétition' },
  url: { type: String, required: true },
  filename: String,
  duree: Number,
  taille: Number,
  pupitreCible: { type: String, enum: ['Tous', 'Soprano', 'Alto', 'Tenor', 'Basse'], default: 'Tous' },
  description: String,
  uploadePar: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.model('Audio', audioSchema);