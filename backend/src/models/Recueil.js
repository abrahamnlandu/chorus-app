import mongoose from 'mongoose';

/**
 * Formats de partitions de la chorale :
 *  - Recueil Hymne
 *  - Recueil agrafé
 *  - Farde étui
 *  - Partition libre (feuille rangée hors recueil)
 */
export const FORMATS = ['Recueil Hymne', 'Recueil agrafé', 'Farde étui', 'Partition libre'];
/** Anciens formats → nouveaux (mise à niveau des données) */
export const ANCIENS_FORMATS = { 'Format Haïti': 'Partition libre', Recueil: 'Recueil Hymne', 'Recueil imprimé': 'Recueil Hymne' };

/** Un recueil ou un classeur physique dans lequel les partitions sont rangées */
const recueilSchema = new mongoose.Schema({
  nom: { type: String, required: true, trim: true },
  format: { type: String, enum: FORMATS, required: true },
  chorale: { type: String, enum: ['Voix', 'Instrumentale'], default: 'Voix' },
  description: String,
  emplacement: String, // où il est rangé (armoire, étagère…)
  actif: { type: Boolean, default: true }
}, { timestamps: true });

recueilSchema.index({ nom: 1, format: 1 }, { unique: true });

export default mongoose.model('Recueil', recueilSchema);
