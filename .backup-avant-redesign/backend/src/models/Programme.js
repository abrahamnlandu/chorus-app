import mongoose from 'mongoose';

const programmeSchema = new mongoose.Schema({
  titre: { type: String, required: true },
  date: { type: Date, required: true },
  heureDebut: String,
  heureFin: String,
  theme: String,
  verset: String,
  predicteur: String,
  conducteur: String,
  items: [{
    ordre: Number,
    titre: String,
    type: { type: String, enum: ['Louange', 'Adoration', 'Chant', 'Prière', 'Prédication', 'Annonces', 'Offrande', 'Autre'] },
    description: String,
    responsable: String,
    chantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chant' },
    duree: Number // minutes
  }],
  statut: { type: String, enum: ['Brouillon', 'Validé', 'Publié'], default: 'Brouillon' },
  publie: { type: Boolean, default: false },
  creePar: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.model('Programme', programmeSchema);