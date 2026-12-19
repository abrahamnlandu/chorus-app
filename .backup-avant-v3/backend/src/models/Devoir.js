import mongoose from 'mongoose';

const devoirSchema = new mongoose.Schema({
  titre: { type: String, required: true },
  consignes: { type: String, required: true },
  chant: { type: mongoose.Schema.Types.ObjectId, ref: 'Chant' },
  audioReference: { type: mongoose.Schema.Types.ObjectId, ref: 'Audio' }, // modèle à écouter
  pupitres: [{ type: String, enum: ['Tous', 'Soprano', 'Alto', 'Tenor', 'Basse', 'Instruments'] }],
  dateLimite: Date,
  statut: { type: String, enum: ['Ouvert', 'Clôturé'], default: 'Ouvert' },
  creePar: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.model('Devoir', devoirSchema);
