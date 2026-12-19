import mongoose from 'mongoose';

const cotisationSchema = new mongoose.Schema({
  choriste: { type: mongoose.Schema.Types.ObjectId, ref: 'Choriste', required: true },
  montant: { type: Number, required: true, min: 0 },
  devise: { type: String, enum: ['CDF', 'USD'], default: 'CDF' }, // Franc congolais ou Dollar américain
  mois: { type: String, required: true }, // "2024-11"
  annee: { type: Number, required: true },
  statut: { type: String, enum: ['Payé', 'En attente', 'En retard'], default: 'En attente' },
  datePaiement: Date,
  modePaiement: { type: String, enum: ['Espèces', 'Mobile Money', 'M-Pesa', 'Airtel Money', 'Orange Money', 'Virement', 'Chèque', 'Autre'], default: 'Espèces' },
  recu: String,
  observation: String,
  enregistrePar: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

cotisationSchema.index({ choriste: 1, mois: 1 }, { unique: true });

export default mongoose.model('Cotisation', cotisationSchema);