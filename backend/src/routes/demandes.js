import { Router } from 'express';
import * as ctrl from '../controllers/demandeController.js';
import { protect, exiger } from '../middlewares/auth.js';

// Demandes de partitions : dirigeant → gestionnaire des partitions
const acces = exiger('demandes.creer', 'demandes.traiter');
const router = Router();
router.get('/', protect, acces, ctrl.getAll);
router.get('/:id', protect, acces, ctrl.getOne);
router.post('/', protect, exiger('demandes.creer'), ctrl.create);
router.put('/:id/statut', protect, exiger('demandes.traiter'), ctrl.changerStatut);
router.put('/:id/chants/:chantId', protect, exiger('demandes.traiter'), ctrl.basculerChantPret);
router.post('/:id/echanges', protect, acces, ctrl.repondre);
router.delete('/:id', protect, exiger('demandes.creer'), ctrl.remove);
export default router;
