import { Router } from 'express';
import * as ctrl from '../controllers/notificationController.js';
import { protect, authorize } from '../middlewares/auth.js';

const router = Router();
router.get('/', protect, ctrl.getAll);
router.post('/', protect, authorize('admin', 'chef'), ctrl.create);
router.post('/:id/send', protect, authorize('admin', 'chef'), ctrl.sendNotification);
router.post('/convoquer', protect, authorize('admin', 'chef'), ctrl.convoquerEvenement);
router.delete('/:id', protect, authorize('admin'), ctrl.remove);
export default router;