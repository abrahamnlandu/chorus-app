import mongoose from 'mongoose';

/** Message d'une discussion de groupe : salon des dirigeants ou discussion publique de la chorale */
const messageSchema = new mongoose.Schema({
  // dirigeants : salon des dirigeants ; general : les deux chorales ; voix / instrumentale : chaque chorale
  canal: { type: String, enum: ['dirigeants', 'general', 'voix', 'instrumentale'], default: 'dirigeants', index: true },
  auteur: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  texte: { type: String, required: true, maxlength: 2000 },
  seance: { type: mongoose.Schema.Types.ObjectId, ref: 'Seance' }, // message lié à une séance
  systeme: { type: Boolean, default: false } // message automatique (désistement, relais…)
}, { timestamps: true });

export default mongoose.model('Message', messageSchema);
