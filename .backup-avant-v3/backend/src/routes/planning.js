import { Router } from 'express';
import * as ctrl from '../controllers/planningController.js';
import { protect, authorize } from '../middlewares/auth.js';

const router = Router();
router.get('/', protect, ctrl.getAll);
router.get('/semaine-type', protect, ctrl.getSemaineType);
router.post('/generer', protect, authorize('admin', 'dirigeant'), ctrl.generer);
router.post('/', protect, authorize('admin', 'dirigeant'), ctrl.create);
router.put('/:id', protect, authorize('admin', 'dirigeant'), ctrl.update);
router.post('/:id/prendre', protect, authorize('admin', 'dirigeant'), ctrl.prendre);
router.post('/:id/indisponible', protect, authorize('admin', 'dirigeant'), ctrl.indisponible);
router.delete('/:id', protect, authorize('admin', 'dirigeant'), ctrl.remove);
export default router;
