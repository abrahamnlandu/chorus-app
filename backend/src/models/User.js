import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ROLES, DELEGATIONS, SECTIONS } from '../config/permissions.js';

const userSchema = new mongoose.Schema({
  nom: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  telephone: String,
  password: { type: String, required: true },
  role: { type: String, enum: ROLES, default: 'choriste' },
  // Tâches confiées par le dirigeant responsable (ex. faire la liste de présence)
  delegations: [{ type: String, enum: DELEGATIONS }],
  // Gestionnaire des partitions : chorale(s) dont il s'occupe (voix par défaut)
  chorales: [{ type: String, enum: SECTIONS }],
  // Un administrateur qui dirige aussi la chorale (affectations, devoirs, salon)
  aussiDirigeant: { type: Boolean, default: false },
  choristeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Choriste' },
  actif: { type: Boolean, default: true }
}, { timestamps: true });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (password) {
  return bcrypt.compare(password, this.password);
};

export default mongoose.model('User', userSchema);
