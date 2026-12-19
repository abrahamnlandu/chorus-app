import mongoose from 'mongoose';

const choristeSchema = new mongoose.Schema({
  nom: { type: String, required: true },
  prenom: { type: String },
  genre: { type: String, enum: ['Frère', 'Sœur'], default: 'Frère' },
  pupitre: { type: String, enum: ['Soprano', 'Alto', 'Tenor', 'Basse'], required: true },
  telephone: String,
  email: String,
  dateNaissance: Date,
  adresse: String,
  actif: { type: Boolean, default: true },
  dateAdhesion: { type: Date, default: Date.now },
  notes: String,
  photo: String
}, { timestamps: true });

export default mongoose.model('Choriste', choristeSchema);