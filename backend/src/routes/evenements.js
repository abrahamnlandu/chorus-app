import { Router } from 'express';
import * as ctrl from '../controllers/evenementController.js';
import { protect, exiger } from '../middlewares/auth.js';

const router = Router();
router.get('/', protect, ctrl.getAll);
router.get('/:id', protect, ctrl.getOne);
router.post('/', protect, exiger('evenements.gerer'), ctrl.create);
router.put('/:id', protect, exiger('evenements.gerer'), ctrl.update);
router.delete('/:id', protect, exiger('evenements.gerer'), ctrl.remove);
export default router;
