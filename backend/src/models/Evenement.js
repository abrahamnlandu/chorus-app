import mongoose from 'mongoose';

const evenementSchema = new mongoose.Schema({
  titre: { type: String, required: true },
  type: { type: String, enum: ['Culte', 'Répétition', 'Concert', 'Répétition générale', 'Autre'], required: true },
  date: { type: Date, required: true },
  // Chorale concernée : chacun ne voit que les événements de sa (ses) chorale(s)
  section: { type: String, enum: ['Toute la chorale', 'Voix', 'Instrumentale'], default: 'Toute la chorale' },
  heureDebut: String,
  heureFin: String,
  lieu: String,
  description: String,
  chantsPrevus: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Chant' }],
  responsable: { type: mongoose.Schema.Types.ObjectId, ref: 'Choriste' }
}, { timestamps: true });

export default mongoose.model('Evenement', evenementSchema);