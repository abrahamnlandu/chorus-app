import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Audio from '../models/Audio.js';

const uploadDir = 'uploads/audio';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadDir),
  filename: (_, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  }
});

export const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (_, file, cb) => {
    const ok = /\.(mp3|wav|m4a|ogg|webm|aac|opus|amr|3gp)$/i.test(file.originalname);
    cb(null, ok);
  }
});

export const getAll = async (req, res) => {
  const { chantId, type, pupitreCible } = req.query;
  const filter = {};
  if (chantId) filter.chantId = chantId;
  if (type) filter.type = type;
  if (pupitreCible) filter.pupitreCible = pupitreCible;
  const audios = await Audio.find(filter)
    .populate('chantId', 'titre')
    .sort({ createdAt: -1 });
  res.json(audios);
};

export const uploadAudio = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Aucun fichier' });
    const audio = await Audio.create({
      titre: req.body.titre || req.file.originalname,
      chantId: req.body.chantId || undefined,
      type: req.body.type || 'Répétition',
      url: `/uploads/audio/${req.file.filename}`,
      filename: req.file.originalname,
      taille: req.file.size,
      pupitreCible: req.body.pupitreCible || 'Tous',
      description: req.body.description,
      uploadePar: req.user.id
    });
    res.status(201).json(audio);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const remove = async (req, res) => {
  const audio = await Audio.findById(req.params.id);
  if (!audio) return res.status(404).json({ message: 'Audio introuvable' });
  // Supprimer le fichier
  const filePath = path.join('uploads/audio', path.basename(audio.url));
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  await audio.deleteOne();
  res.json({ message: 'Audio supprimé' });
};