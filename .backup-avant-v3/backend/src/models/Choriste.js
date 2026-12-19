import mongoose from 'mongoose';

const choristeSchema = new mongoose.Schema({
  nom: { type: String, required: true },
  prenom: { type: String },
  genre: { type: String, enum: ['Frère', 'Sœur'], default: 'Frère' },
  // Chorale voix ou chorale instrumentale
  section: { type: String, enum: ['Voix', 'Instrumentale'], default: 'Voix' },
  // Pupitre : obligatoire pour la chorale voix
  pupitre: {
    type: String,
    enum: ['Soprano', 'Alto', 'Tenor', 'Basse'],
    required: function () { return this.section !== 'Instrumentale'; }
  },
  instrument: String, // ex. Clavier, Guitare basse, Batterie…
  etatCivil: { type: String, enum: ['Célibataire', 'Marié(e)', 'Veuf/Veuve', 'Autre'], default: 'Célibataire' },
  fonction: {
    type: String,
    enum: ['Choriste', 'Dirigeant', 'Gestionnaire des partitions', 'Chef de pupitre', 'Instrumentiste', 'Autre'],
    default: 'Choriste'
  },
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
