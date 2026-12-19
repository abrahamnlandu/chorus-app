import { Router } from 'express';
import * as ctrl from '../controllers/userController.js';
import { protect, authorize } from '../middlewares/auth.js';

const router = Router();
router.get('/equipe', protect, ctrl.equipe);
router.get('/', protect, authorize('admin'), ctrl.getAll);
router.post('/', protect, authorize('admin'), ctrl.create);
router.put('/:id', protect, authorize('admin'), ctrl.update);
router.delete('/:id', protect, authorize('admin'), ctrl.remove);
export default router;
