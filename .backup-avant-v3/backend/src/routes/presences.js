import { Router } from 'express';
import * as ctrl from '../controllers/presenceController.js';
import { protect, authorize } from '../middlewares/auth.js';

const router = Router();
router.get('/stats', protect, ctrl.stats);
router.get('/', protect, ctrl.getAll);
router.get('/:id', protect, ctrl.getOne);
router.post('/', protect, authorize('admin', 'chef'), ctrl.create);
router.put('/:id', protect, authorize('admin', 'chef'), ctrl.update);
router.delete('/:id', protect, authorize('admin'), ctrl.remove);
export default router;