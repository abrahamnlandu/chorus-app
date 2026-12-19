import mongoose from 'mongoose';

/**
 * Formats de partitions préparés par le gestionnaire :
 *  - Format Haïti
 *  - trois groupes de recueils : recueil, recueil imprimé, recueil agrafé
 *  - partitions libres, rangées hors recueil (classeur, chemise…)
 */
export const FORMATS = ['Format Haïti', 'Recueil', 'Recueil imprimé', 'Recueil agrafé', 'Partition libre'];

/** Un recueil ou un classeur physique dans lequel les partitions sont rangées */
const recueilSchema = new mongoose.Schema({
  nom: { type: String, required: true, trim: true },
  format: { type: String, enum: FORMATS, required: true },
  description: String,
  emplacement: String, // où il est rangé (armoire, étagère…)
  actif: { type: Boolean, default: true }
}, { timestamps: true });

recueilSchema.index({ nom: 1, format: 1 }, { unique: true });

export default mongoose.model('Recueil', recueilSchema);
