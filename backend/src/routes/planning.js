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
// Publication : dirigeants, gestionnaire de la chorale ou publieur désigné (vérifié dans le contrôleur)
router.put('/:id/compte-rendu', protect, ctrl.publierCompteRendu);
router.delete('/:id/compte-rendu', protect, ctrl.retirerCompteRendu);
router.get('/charge', protect, exiger('planning.organiser'), ctrl.charge);
// Organisation : responsable, ou dirigeant délégué pour la chorale instrumentale (chorale vérifiée dans le contrôleur)
router.post('/generer', protect, exiger('planning.organiser', 'planning.instru'), ctrl.generer);
router.post('/', protect, exiger('planning.organiser', 'planning.instru'), ctrl.create);
router.put('/:id', protect, exiger('planning.organiser', 'planning.instru', 'planning.repondre'), ctrl.update);
router.delete('/:id', protect, exiger('planning.organiser', 'planning.instru'), ctrl.remove);
router.post('/:id/confirmer', protect, exiger('planning.repondre'), ctrl.confirmer);
router.post('/:id/indisponible', protect, exiger('planning.repondre'), ctrl.indisponible);
router.post('/:id/volontaire', protect, exiger('planning.repondre'), ctrl.volontaire);
export default router;
