import { Router } from 'express';
import * as ctrl from '../controllers/demandeController.js';
import { protect, authorize } from '../middlewares/auth.js';

// Demandes de partitions : dirigeant → gestionnaire des partitions
const router = Router();
router.get('/', protect, authorize('admin', 'dirigeant', 'partitions'), ctrl.getAll);
router.get('/:id', protect, authorize('admin', 'dirigeant', 'partitions'), ctrl.getOne);
router.post('/', protect, authorize('admin', 'dirigeant'), ctrl.create);
router.put('/:id/statut', protect, authorize('admin', 'dirigeant', 'partitions'), ctrl.changerStatut);
router.post('/:id/echanges', protect, authorize('admin', 'dirigeant', 'partitions'), ctrl.repondre);
router.delete('/:id', protect, authorize('admin', 'dirigeant'), ctrl.remove);
export default router;
