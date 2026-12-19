import { Router } from 'express';
import * as ctrl from '../controllers/audioController.js';
import { protect, exiger } from '../middlewares/auth.js';

const router = Router();
router.get('/', protect, ctrl.getAll);
router.post('/', protect, exiger('audio.gerer'), ctrl.upload.single('file'), ctrl.uploadAudio);
router.delete('/:id', protect, exiger('audio.gerer'), ctrl.remove);
export default router;
