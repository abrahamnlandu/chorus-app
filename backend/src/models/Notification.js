import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  titre: { type: String, required: true },
  message: { type: String, required: true },
  destinataires: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Choriste' }],
  type: {
    type: String,
    enum: ['Convocation', 'Rappel', 'Annonce', 'Urgent', 'Info'],
    default: 'Info'
  },
  evenementId: { type: mongoose.Schema.Types.ObjectId, ref: 'Evenement' },
  envoyee: { type: Boolean, default: false },
  dateEnvoi: Date,
  canal: { type: String, enum: ['Email', 'SMS', 'App'], default: 'Email' }
}, { timestamps: true });

export default mongoose.model('Notification', notificationSchema);