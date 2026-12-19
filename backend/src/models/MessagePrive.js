import mongoose from 'mongoose';

/**
 * Message privé entre deux membres.
 * Un choriste écrit au dirigeant responsable ou au dirigeant programmé pour une séance ;
 * les dirigeants répondent et peuvent écrire à tout membre.
 */
const messagePriveSchema = new mongoose.Schema({
  de: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  a: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  texte: { type: String, required: true, maxlength: 4000 },
  seance: { type: mongoose.Schema.Types.ObjectId, ref: 'Seance' }, // séance dont il est question
  lu: { type: Boolean, default: false }
}, { timestamps: true });

messagePriveSchema.index({ de: 1, a: 1, createdAt: -1 });
messagePriveSchema.index({ a: 1, lu: 1 });

export default mongoose.model('MessagePrive', messagePriveSchema);
