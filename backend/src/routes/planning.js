import { Router } from 'express';
import * as ctrl from '../controllers/planningController.js';
import { protect, exiger } from '../middlewares/auth.js';

/**
 * Planning : le dirigeant responsable organise la semaine et affecte les dirigeants ;
 * chaque dirigeant affecté répond seulement s'il est disponible ou non.
 */
const router = Router();
router.get('/', protect, ctrl.getAll);
router.get('/semaine-type', protect, ctrl.getSemaineType);
router.get('/comptes-rendus', protect, ctrl.comptesRendus);
router.put('/:id/compte-rendu', protect, exiger('seances.publier'), ctrl.publierCompteRendu);
router.delete('/:id/compte-rendu', protect, exiger('seances.publier'), ctrl.retirerCompteRendu);
router.get('/charge', protect, exiger('planning.organiser'), ctrl.charge);
router.post('/generer', protect, exiger('planning.organiser'), ctrl.generer);
router.post('/', protect, exiger('planning.organiser'), ctrl.create);
router.put('/:id', protect, exiger('planning.organiser', 'planning.repondre'), ctrl.update);
router.delete('/:id', protect, exiger('planning.organiser'), ctrl.remove);
router.post('/:id/confirmer', protect, exiger('planning.repondre'), ctrl.confirmer);
router.post('/:id/indisponible', protect, exiger('planning.repondre'), ctrl.indisponible);
router.post('/:id/volontaire', protect, exiger('planning.repondre'), ctrl.volontaire);
export default router;
