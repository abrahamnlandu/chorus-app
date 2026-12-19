import { Router } from 'express';
import * as ctrl from '../controllers/notificationController.js';
import { protect, exiger } from '../middlewares/auth.js';

const router = Router();
router.get('/', protect, exiger('notifications.envoyer'), ctrl.getAll);
router.post('/', protect, exiger('notifications.envoyer'), ctrl.create);
router.post('/:id/send', protect, exiger('notifications.envoyer'), ctrl.sendNotification);
router.post('/convoquer', protect, exiger('notifications.envoyer'), ctrl.convoquerEvenement);
router.delete('/:id', protect, exiger('notifications.envoyer'), ctrl.remove);
export default router;
