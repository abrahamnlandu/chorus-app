import { Router } from 'express';
import * as ctrl from '../controllers/choristeController.js';
import { protect, exiger } from '../middlewares/auth.js';

const router = Router();
router.get('/', protect, exiger('choristes.voir', 'devoirs.donner'), ctrl.getAll);
router.get('/appel', protect, ctrl.appel);
router.get('/:id', protect, exiger('choristes.voir'), ctrl.getOne);
router.post('/', protect, exiger('choristes.gerer'), ctrl.create);
router.put('/:id', protect, exiger('choristes.gerer'), ctrl.update);
router.delete('/:id', protect, exiger('choristes.supprimer'), ctrl.remove);
export default router;
