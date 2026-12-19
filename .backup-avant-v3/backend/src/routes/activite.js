import { Router } from 'express';
import { resume } from '../controllers/activiteController.js';
import { protect } from '../middlewares/auth.js';

const router = Router();
router.get('/', protect, resume);
export default router;
