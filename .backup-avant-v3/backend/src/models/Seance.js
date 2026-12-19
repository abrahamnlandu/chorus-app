import mongoose from 'mongoose';

/**
 * Une séance du planning hebdomadaire : répétition ou culte,
 * avec son dirigeant et le suivi des indisponibilités / remplacements.
 */
const seanceSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  type: { type: String, enum: ['Répétition', 'Culte'], required: true },
  section: { type: String, enum: ['Toute la chorale', 'Voix', 'Instrumentale'], default: 'Toute la chorale' },
  heure: String,                // « 15:00 » ou libellé (« Après le culte »)
  titre: String,
  instrumentalePreste: { type: Boolean, default: false }, // dimanche : la chorale instrumentale preste
  dirigeant: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  statut: {
    type: String,
    enum: ['À pourvoir', 'Confirmée', 'Remplaçant recherché', 'Annulée'],
    default: 'À pourvoir'
  },
  motifIndisponibilite: String,
  dirigeantInitial: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // celui qui s'est désisté
  chants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Chant' }],
  notes: String
}, { timestamps: true });

seanceSchema.index({ date: 1, type: 1, section: 1 }, { unique: true });

export default mongoose.model('Seance', seanceSchema);
