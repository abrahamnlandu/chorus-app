import { Router } from 'express';
import * as ctrl from '../controllers/devoirController.js';
import { protect, exiger } from '../middlewares/auth.js';
import { uploadAudio } from '../config/upload.js';

const upload = uploadAudio('devoirs');
const router = Router();
router.get('/', protect, ctrl.getAll);
router.get('/destinataires', protect, ctrl.destinataires);
router.get('/:id', protect, ctrl.getOne);
router.post('/', protect, exiger('devoirs.donner'), ctrl.create);
router.put('/:id', protect, exiger('devoirs.donner'), ctrl.update);
router.delete('/:id', protect, exiger('devoirs.donner'), ctrl.remove);
// Le choriste rend son audio ; un dirigeant peut aussi déposer pour un choriste
router.post('/:id/soumissions', protect, upload.single('file'), ctrl.soumettre);
router.put('/:id/soumissions/:sid/corriger', protect, exiger('devoirs.donner'), ctrl.corriger);
router.delete('/:id/soumissions/:sid', protect, exiger('devoirs.donner'), ctrl.supprimerSoumission);
export default router;
