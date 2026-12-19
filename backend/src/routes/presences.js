import { Router } from 'express';
import * as ctrl from '../controllers/presenceController.js';
import { protect, exiger } from '../middlewares/auth.js';

const router = Router();
router.get('/stats', protect, exiger('presences.voir'), ctrl.stats);
router.get('/', protect, exiger('presences.voir'), ctrl.getAll);
router.get('/:id', protect, exiger('presences.voir'), ctrl.getOne);
router.post('/', protect, exiger('presences.pointer'), ctrl.create);
router.put('/:id', protect, exiger('presences.pointer'), ctrl.update);
router.delete('/:id', protect, exiger('presences.supprimer'), ctrl.remove);
export default router;
