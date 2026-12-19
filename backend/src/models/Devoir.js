import mongoose from 'mongoose';

/**
 * Devoir donné par un dirigeant :
 *  - en groupe : toute la chorale, un ou plusieurs pupitres, les instrumentistes ;
 *  - individuel : un ou plusieurs choristes nommément désignés.
 */
const devoirSchema = new mongoose.Schema({
  titre: { type: String, required: true },
  consignes: { type: String, required: true },
  chant: { type: mongoose.Schema.Types.ObjectId, ref: 'Chant' },
  audioReference: { type: mongoose.Schema.Types.ObjectId, ref: 'Audio' }, // modèle à écouter
  cible: { type: String, enum: ['Groupe', 'Individuel'], default: 'Groupe' },
  pupitres: [{ type: String, enum: ['Tous', 'Soprano', 'Alto', 'Tenor', 'Basse', 'Instruments'] }],
  choristes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Choriste' }],
  dateLimite: Date,
  statut: { type: String, enum: ['Ouvert', 'Clôturé'], default: 'Ouvert' },
  creePar: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.model('Devoir', devoirSchema);
