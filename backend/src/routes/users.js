import { Router } from 'express';
import * as ctrl from '../controllers/userController.js';
import { protect, exiger } from '../middlewares/auth.js';

const router = Router();
router.get('/equipe', protect, ctrl.equipe);
// Le dirigeant responsable confie la liste de présence (délégation)
router.get('/membres', protect, exiger('equipe.gerer'), ctrl.membres);
router.put('/:id/delegations', protect, exiger('equipe.gerer'), ctrl.delegations);
// Administration de la plateforme
router.get('/', protect, exiger('utilisateurs.gerer'), ctrl.getAll);
router.post('/', protect, exiger('utilisateurs.gerer'), ctrl.create);
router.put('/:id', protect, exiger('utilisateurs.gerer'), ctrl.update);
router.delete('/:id', protect, exiger('utilisateurs.gerer'), ctrl.remove);
export default router;
