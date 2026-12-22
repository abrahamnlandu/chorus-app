import { Router } from 'express';
import * as ctrl from '../controllers/collecteController.js';
import { protect, exiger } from '../middlewares/auth.js';

// Collectes d'entraide : ouvertes par les dirigeants ; gérées par le dirigeant qui l'a ouverte et le responsable
const router = Router();
router.use(protect);
router.get('/', exiger('collectes.voir'), ctrl.getAll);
router.get('/:id', exiger('collectes.voir'), ctrl.getOne);
router.post('/', exiger('collectes.ouvrir'), ctrl.create);
router.put('/:id', exiger('collectes.ouvrir', 'collectes.gerer'), ctrl.update);
router.delete('/:id', exiger('collectes.ouvrir', 'collectes.gerer'), ctrl.remove);
router.post('/:id/dons', exiger('collectes.ouvrir', 'collectes.gerer'), ctrl.ajouterDon);
router.delete('/:id/dons/:donId', exiger('collectes.ouvrir', 'collectes.gerer'), ctrl.retirerDon);
export default router;
