import { Router } from 'express';
import * as ctrl from '../controllers/audioController.js';
import { protect, authorize } from '../middlewares/auth.js';

const router = Router();
router.get('/', protect, ctrl.getAll);
router.post('/', protect, authorize('admin', 'chef', 'partitions'), ctrl.upload.single('file'), ctrl.uploadAudio);
router.delete('/:id', protect, authorize('admin', 'chef', 'partitions'), ctrl.remove);
export default router;