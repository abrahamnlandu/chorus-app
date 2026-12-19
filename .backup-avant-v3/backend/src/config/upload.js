import multer from 'multer';
import path from 'path';
import fs from 'fs';

/** Crée un middleware d'envoi de fichiers rangés dans uploads/<dossier> */
export const makeUpload = (dossier, extensions, maxMo) => {
  const dir = path.join('uploads', dossier);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const regex = new RegExp(`\\.(${extensions.join('|')})$`, 'i');
  return multer({
    storage: multer.diskStorage({
      destination: (_, __, cb) => cb(null, dir),
      filename: (_, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`)
    }),
    limits: { fileSize: maxMo * 1024 * 1024 },
    fileFilter: (_, file, cb) => cb(null, regex.test(file.originalname))
  });
};

export const AUDIO_EXT = ['mp3', 'wav', 'm4a', 'ogg', 'webm', 'aac', 'opus', 'amr', '3gp'];

export const uploadAudio = (dossier) => makeUpload(dossier, AUDIO_EXT, 50);
export const uploadPdf = makeUpload('partitions', ['pdf'], 30);

/** Supprime un fichier servi sous /uploads/... */
export const supprimerFichier = (url) => {
  if (!url?.startsWith('/uploads/')) return;
  const p = path.join(process.cwd(), url.replace(/^\//, ''));
  if (fs.existsSync(p)) fs.unlinkSync(p);
};
