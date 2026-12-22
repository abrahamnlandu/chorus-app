import { Router } from 'express';
import * as ctrl from '../controllers/presenceController.js';
import { protect, exiger } from '../middlewares/auth.js';

// Lecture et pointage : chorale(s) confiée(s) et pointeur désigné, vérifiés dans le contrôleur
const router = Router();
router.get('/stats', protect, exiger('presences.voir'), ctrl.stats);
router.get('/', protect, ctrl.getAll);
router.get('/:id', protect, ctrl.getOne);
router.post('/', protect, ctrl.create);
router.put('/:id', protect, ctrl.update);
router.delete('/:id', protect, exiger('presences.supprimer'), ctrl.remove);
export default router;
