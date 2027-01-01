import mongoose from 'mongoose';

/**
 * Une séance du planning hebdomadaire : répétition ou culte.
 *
 * Le dirigeant responsable affecte un dirigeant ; celui-ci répond seulement
 * s'il est disponible (« Confirmée ») ou non (« Remplaçant à désigner »).
 * Dans ce dernier cas, les autres dirigeants peuvent se proposer et
 * le responsable désigne le remplaçant.
 */
export const STATUTS_SEANCE = ['À affecter', 'En attente de réponse', 'Confirmée', 'Remplaçant à désigner', 'Annulée'];

const seanceSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  type: { type: String, enum: ['Répétition', 'Culte'], required: true },
  section: { type: String, enum: ['Toute la chorale', 'Voix', 'Instrumentale'], default: 'Toute la chorale' },
  heure: String,                // « 15:30 – 17:30 » ou libellé (« Matin »)
  titre: String,
  instrumentalePreste: { type: Boolean, default: false }, // dimanche : la chorale instrumentale preste
  apprenants: { type: Boolean, default: false }, // répétition : les apprenants sont appelés à y prendre part
  dirigeant: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },            // dirigeant principal
  // Autres dirigeants qui conduisent aussi la séance (chacun répond pour lui)
  codirigeants: [{
    _id: false,
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reponse: { type: String, enum: ['En attente', 'Disponible'], default: 'En attente' }
  }],
  ferie: String,                // nom du jour férié (culte du matin)
  statut: { type: String, enum: STATUTS_SEANCE, default: 'À affecter' },
  affectePar: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  affecteLe: Date,
  reponduLe: Date,
  motifIndisponibilite: String,
  dirigeantInitial: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // celui qui s'est déclaré indisponible
  volontaires: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],     // dirigeants disponibles pour remplacer
  pointeur: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },           // chargé de la liste de présence
  publieur: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },           // chargé de publier les cantiques chantés
  chants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Chant' }], // cantiques prévus
  notes: String,
  // Après la séance : cantiques chantés (voix) ou joués (instrumentale), et qui les a dirigés
  compteRendu: {
    morceaux: [{
      _id: false,
      chant: { type: mongoose.Schema.Types.ObjectId, ref: 'Chant' },
      titre: String,                 // cantique absent du répertoire
      dirigeant: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      dirigeantExterne: String
    }],
    dirigeants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // qui a conduit la séance
    dirigeantsExternes: [String],    // dirigeants invités
    remarques: String,
    publiePar: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    publieLe: Date
  }
}, { timestamps: true });

seanceSchema.index({ date: 1, type: 1, section: 1 }, { unique: true });

export default mongoose.model('Seance', seanceSchema);
