import mongoose from 'mongoose';

/**
 * Liste de présence d'une répétition ou d'un culte.
 * Les retardataires figurent parmi les présents et, en plus, dans « choristesRetard ».
 * Les dirigeants ne sont pas pointés : seuls ceux qui ont conduit la séance sont notés.
 */
const presenceSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  type: { type: String, enum: ['Culte', 'Répétition', 'Répétition générale', 'Autre'], required: true },
  // Quelle partie de la chorale a été pointée
  section: { type: String, enum: ['Toute la chorale', 'Voix', 'Instrumentale'], default: 'Toute la chorale' },
  titre: String,
  seance: { type: mongoose.Schema.Types.ObjectId, ref: 'Seance' },
  // Répétition : les apprenants n'y sont pointés que s'ils sont appelés à y prendre part
  apprenants: { type: Boolean, default: false },
  // Dirigeant(s) qui ont effectivement conduit la répétition ou le service
  dirigeants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  dirigeantsExternes: [String], // dirigeants invités, sans compte dans Chorus
  choristesPresents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Choriste' }],
  choristesRetard: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Choriste' }],
  choristesAbsents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Choriste' }],
  choristesExcuses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Choriste' }],
  observations: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  modifiePar: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.model('Presence', presenceSchema);
