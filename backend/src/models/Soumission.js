import mongoose from 'mongoose';

/**
 * Audio rendu par un choriste pour un devoir, et sa correction.
 * Le choriste choisit à qui il répond :
 *  - auteur    : seulement au dirigeant qui a donné le devoir (réponse privée)
 *  - dirigeant : à un autre dirigeant précis (réponse privée)
 *  - tous      : à tous les dirigeants
 */
const soumissionSchema = new mongoose.Schema({
  devoir: { type: mongoose.Schema.Types.ObjectId, ref: 'Devoir', required: true },
  choriste: { type: mongoose.Schema.Types.ObjectId, ref: 'Choriste', required: true },
  audioUrl: { type: String, required: true },
  filename: String,
  taille: Number,
  message: String, // mot du choriste
  destinataire: {
    mode: { type: String, enum: ['auteur', 'dirigeant', 'tous'], default: 'tous' },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  statut: { type: String, enum: ['À corriger', 'Validé', 'À reprendre'], default: 'À corriger' },
  correction: {
    commentaire: String,
    note: { type: Number, min: 0, max: 10 },
    corrigePar: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    corrigeLe: Date
  },
  versions: { type: Number, default: 1 },
  envoyePar: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

soumissionSchema.index({ devoir: 1, choriste: 1 }, { unique: true });

export default mongoose.model('Soumission', soumissionSchema);
