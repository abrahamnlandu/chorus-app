import { Router } from 'express';
import * as ctrl from '../controllers/messageController.js';
import { protect, exiger } from '../middlewares/auth.js';

// Salon réservé aux dirigeants (et à l'administrateur)
const router = Router();
router.get('/', protect, exiger('salon.acceder'), ctrl.getAll);
router.post('/', protect, exiger('salon.acceder'), ctrl.create);
router.delete('/:id', protect, exiger('salon.acceder'), ctrl.remove);
export default router;
