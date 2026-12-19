import mongoose from 'mongoose';

/** Message du salon des dirigeants */
const messageSchema = new mongoose.Schema({
  canal: { type: String, enum: ['dirigeants'], default: 'dirigeants' },
  auteur: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  texte: { type: String, required: true, maxlength: 2000 },
  seance: { type: mongoose.Schema.Types.ObjectId, ref: 'Seance' }, // message lié à une séance
  systeme: { type: Boolean, default: false } // message automatique (désistement, relais…)
}, { timestamps: true });

export default mongoose.model('Message', messageSchema);
