import { Router } from 'express';
import * as ctrl from '../controllers/conversationController.js';
import { protect } from '../middlewares/auth.js';

// Messages privés : chaque membre connecté (les règles sont dans le contrôleur)
const router = Router();
router.use(protect);
router.get('/', ctrl.conversations);
router.get('/contacts', ctrl.contacts);
router.delete('/messages/:id', ctrl.supprimer);
router.get('/:userId', ctrl.fil);
router.post('/:userId', ctrl.envoyer);
export default router;
