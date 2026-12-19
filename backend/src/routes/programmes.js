import { Router } from 'express';
import * as ctrl from '../controllers/programmeController.js';
import { protect, exiger } from '../middlewares/auth.js';

const router = Router();
router.get('/', protect, ctrl.getAll);
router.get('/:id', protect, ctrl.getOne);
router.get('/:id/pdf', protect, ctrl.exportPDF);
router.post('/', protect, exiger('programmes.gerer'), ctrl.create);
router.put('/:id', protect, exiger('programmes.gerer'), ctrl.update);
router.delete('/:id', protect, exiger('programmes.gerer'), ctrl.remove);
export default router;
