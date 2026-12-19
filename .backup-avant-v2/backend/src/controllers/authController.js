import User from '../models/User.js';
import jwt from 'jsonwebtoken';

const signToken = (user) => jwt.sign(
  { id: user._id, role: user.role, nom: user.nom },
  process.env.JWT_SECRET,
  { expiresIn: '7d' }
);

export const register = async (req, res) => {
  try {
    const { nom, email, password, role } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email déjà utilisé' });
    const user = await User.create({ nom, email, password, role });
    res.status(201).json({ token: signToken(user), user: { id: user._id, nom, email, role } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Identifiants invalides' });
    const ok = await user.comparePassword(password);
    if (!ok) return res.status(400).json({ message: 'Identifiants invalides' });
    res.json({ token: signToken(user), user: { id: user._id, nom: user.nom, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const me = async (req, res) => {
  const user = await User.findById(req.user.id).select('-password');
  res.json(user);
};