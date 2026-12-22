import mongoose from 'mongoose';

/**
 * Collecte d'entraide : ouverte à la demande des dirigeants pour soutenir
 * un membre (ou une personne) dans le besoin. Il n'y a pas de cotisation régulière.
 * Le bénéficiaire peut être nommé, rester discret (nom réservé aux dirigeants) ou ne pas être connu.
 */
export const DEVISES = ['CDF', 'USD'];
export const MODES = ['Espèces', 'M-Pesa', 'Airtel Money', 'Orange Money', 'Virement', 'Autre'];

const contributionSchema = new mongoose.Schema({
  choriste: { type: mongoose.Schema.Types.ObjectId, ref: 'Choriste' },
  nomLibre: String,                 // donateur hors fichier
  anonyme: { type: Boolean, default: false },
  montant: { type: Number, required: true, min: 0 },
  devise: { type: String, enum: DEVISES, default: 'CDF' },
  mode: { type: String, enum: MODES, default: 'Espèces' },
  date: { type: Date, default: Date.now },
  enregistrePar: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});

const collecteSchema = new mongoose.Schema({
  titre: { type: String, required: true, trim: true },
  motif: String,
  beneficiaire: { type: mongoose.Schema.Types.ObjectId, ref: 'Choriste' },
  beneficiaireLibre: String,        // personne hors fichier
  beneficiaireMasque: { type: Boolean, default: false }, // nom connu des seuls dirigeants
  demandeePar: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  objectif: { montant: { type: Number, min: 0 }, devise: { type: String, enum: DEVISES, default: 'CDF' } },
  dateLimite: Date,
  statut: { type: String, enum: ['Ouverte', 'Clôturée', 'Remise'], default: 'Ouverte' },
  contributions: [contributionSchema],
  remise: { date: Date, note: String, par: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } }
}, { timestamps: true });

export default mongoose.model('Collecte', collecteSchema);
