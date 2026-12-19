import { Router } from 'express';
import * as ctrl from '../controllers/chantController.js';
import { protect, authorize } from '../middlewares/auth.js';
import { uploadPdf } from '../config/upload.js';

const router = Router();
router.get('/', protect, ctrl.getAll);
router.get('/:id', protect, ctrl.getOne);
router.post('/', protect, authorize('admin', 'dirigeant', 'partitions'), ctrl.create);
router.put('/:id', protect, authorize('admin', 'dirigeant', 'partitions'), ctrl.update);
router.delete('/:id', protect, authorize('admin'), ctrl.remove);
router.post('/:id/partitions', protect, authorize('admin', 'dirigeant', 'partitions'), uploadPdf.single('file'), ctrl.ajouterPartition);
router.delete('/:id/partitions/:pid', protect, authorize('admin', 'dirigeant', 'partitions'), ctrl.supprimerPartition);
export default router;
