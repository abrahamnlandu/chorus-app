import mongoose from 'mongoose';

const presenceSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  type: { type: String, enum: ['Culte', 'Répétition', 'Répétition générale', 'Autre'], required: true },
  // Quelle partie de la chorale a été pointée
  section: { type: String, enum: ['Toute la chorale', 'Voix', 'Instrumentale'], default: 'Toute la chorale' },
  titre: String,
  seance: { type: mongoose.Schema.Types.ObjectId, ref: 'Seance' },
  choristesPresents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Choriste' }],
  choristesAbsents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Choriste' }],
  choristesExcuses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Choriste' }],
  observations: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.model('Presence', presenceSchema);
