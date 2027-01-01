import mongoose from 'mongoose';

export const SECTIONS = ['Voix', 'Instrumentale'];
export const FONCTIONS_DIRIGEANTS = ['Dirigeant', 'Dirigeant responsable'];

const choristeSchema = new mongoose.Schema({
  nom: { type: String, required: true },
  prenom: { type: String },
  genre: { type: String, enum: ['Frère', 'Sœur'], default: 'Frère' },
  // Un membre peut appartenir à la chorale voix, à la chorale instrumentale, ou aux deux
  sections: {
    type: [{ type: String, enum: SECTIONS }],
    default: ['Voix'],
    validate: { validator: (v) => Array.isArray(v) && v.length > 0, message: 'Choisissez au moins une chorale' }
  },
  // Apprenants : chorale(s) pour lesquelles le membre est encore en apprentissage avant de la rejoindre
  apprentissage: { type: [{ type: String, enum: SECTIONS }], default: [] },
  section: { type: String, enum: SECTIONS, select: false }, // ancien champ (une seule chorale), migré vers « sections »
  // Pupitre : obligatoire pour la chorale voix (facultatif pour un apprenant de la voix)
  pupitre: {
    type: String,
    enum: ['Soprano', 'Alto', 'Tenor', 'Basse'],
    required: [function () { return (this.sections || []).includes('Voix') && !(this.apprentissage || []).includes('Voix'); }, 'Le pupitre est obligatoire pour la chorale voix']
  },
  instrument: String, // ex. Piano, Violon, Flûte…
  etatCivil: { type: String, enum: ['Célibataire', 'Marié(e)', 'Veuf/Veuve', 'Autre'], default: 'Célibataire' },
  fonction: {
    type: String,
    enum: ['Choriste', 'Dirigeant', 'Dirigeant responsable', 'Gestionnaire des partitions', 'Chef de pupitre', 'Instrumentiste', 'Autre'],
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

/** Les dirigeants appartiennent d'office aux deux chorales */
export const normaliserSections = (data) => {
  if (FONCTIONS_DIRIGEANTS.includes(data.fonction)) data.sections = [...SECTIONS];
  if (Array.isArray(data.sections)) data.sections = SECTIONS.filter((s) => data.sections.includes(s));
  // L'apprentissage ne porte que sur les chorales du membre ; un dirigeant n'est pas apprenant
  if (Array.isArray(data.apprentissage)) {
    data.apprentissage = FONCTIONS_DIRIGEANTS.includes(data.fonction) ? []
      : SECTIONS.filter((s) => data.apprentissage.includes(s) && (!data.sections || data.sections.includes(s)));
  }
  return data;
};

choristeSchema.pre('validate', function () {
  normaliserSections(this);
});

export default mongoose.model('Choriste', choristeSchema);
