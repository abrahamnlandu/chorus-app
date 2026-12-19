import { Router } from 'express';
import * as ctrl from '../controllers/cotisationController.js';
import { protect, exiger } from '../middlewares/auth.js';

// Trésorerie : consultée par le responsable, gérée par l'administrateur
const router = Router();
router.get('/stats', protect, exiger('cotisations.voir'), ctrl.stats);
router.get('/', protect, exiger('cotisations.voir'), ctrl.getAll);
router.get('/:id', protect, exiger('cotisations.voir'), ctrl.getOne);
router.post('/', protect, exiger('cotisations.gerer'), ctrl.create);
router.post('/generer-mois', protect, exiger('cotisations.gerer'), ctrl.genererMois);
router.put('/:id', protect, exiger('cotisations.gerer'), ctrl.update);
router.put('/:id/payer', protect, exiger('cotisations.gerer'), ctrl.marquerPaye);
router.delete('/:id', protect, exiger('cotisations.gerer'), ctrl.remove);
export default router;
