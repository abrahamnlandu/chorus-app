import { Router } from 'express';
import * as ctrl from '../controllers/chantController.js';
import { protect, exiger } from '../middlewares/auth.js';
import { uploadPdf } from '../config/upload.js';

const router = Router();
router.get('/', protect, ctrl.getAll);
router.get('/classement', protect, exiger('partitions.gerer'), ctrl.classement);
router.get('/:id', protect, ctrl.getOne);
router.post('/', protect, exiger('repertoire.gerer'), ctrl.create);
router.put('/:id', protect, exiger('repertoire.gerer'), ctrl.update);
router.delete('/:id', protect, exiger('repertoire.supprimer'), ctrl.remove);
// Partitions : le gestionnaire des partitions les dépose et les classe
router.post('/:id/partitions', protect, exiger('partitions.gerer'), uploadPdf.single('file'), ctrl.ajouterPartition);
router.put('/:id/partitions/:pid', protect, exiger('partitions.gerer'), uploadPdf.single('file'), ctrl.modifierPartition);
router.delete('/:id/partitions/:pid', protect, exiger('partitions.gerer'), ctrl.supprimerPartition);
export default router;
