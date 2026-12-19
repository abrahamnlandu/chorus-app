import { Router } from 'express';
import * as ctrl from '../controllers/recueilController.js';
import { protect, exiger } from '../middlewares/auth.js';

// Recueils et classeurs où sont rangées les partitions
const router = Router();
router.get('/', protect, ctrl.getAll);
router.post('/', protect, exiger('recueils.gerer'), ctrl.create);
router.put('/:id', protect, exiger('recueils.gerer'), ctrl.update);
router.delete('/:id', protect, exiger('recueils.gerer'), ctrl.remove);
export default router;
