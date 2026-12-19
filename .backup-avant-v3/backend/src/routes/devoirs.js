import { Router } from 'express';
import * as ctrl from '../controllers/devoirController.js';
import { protect, authorize } from '../middlewares/auth.js';
import { uploadAudio } from '../config/upload.js';

const upload = uploadAudio('devoirs');
const router = Router();
router.get('/', protect, ctrl.getAll);
router.get('/:id', protect, ctrl.getOne);
router.post('/', protect, authorize('admin', 'dirigeant'), ctrl.create);
router.put('/:id', protect, authorize('admin', 'dirigeant'), ctrl.update);
router.delete('/:id', protect, authorize('admin', 'dirigeant'), ctrl.remove);
// Tout utilisateur connecté peut rendre son audio ; un dirigeant peut déposer pour un choriste
router.post('/:id/soumissions', protect, upload.single('file'), ctrl.soumettre);
router.put('/:id/soumissions/:sid/corriger', protect, authorize('admin', 'dirigeant'), ctrl.corriger);
router.delete('/:id/soumissions/:sid', protect, authorize('admin', 'dirigeant'), ctrl.supprimerSoumission);
export default router;
