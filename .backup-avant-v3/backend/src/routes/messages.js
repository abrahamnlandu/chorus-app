import { Router } from 'express';
import * as ctrl from '../controllers/messageController.js';
import { protect, authorize } from '../middlewares/auth.js';

// Salon réservé aux dirigeants (et à l'administrateur)
const router = Router();
router.get('/', protect, authorize('admin', 'dirigeant'), ctrl.getAll);
router.post('/', protect, authorize('admin', 'dirigeant'), ctrl.create);
router.delete('/:id', protect, authorize('admin', 'dirigeant'), ctrl.remove);
export default router;
