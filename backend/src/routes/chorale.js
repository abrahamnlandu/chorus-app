import { Router } from 'express';
import * as ctrl from '../controllers/messageController.js';
import { protect } from '../middlewares/auth.js';

// Discussion publique : tous les membres connectés
const router = Router();
router.use(protect, (req, _res, next) => { req.canal = 'chorale'; next(); });
router.get('/', ctrl.getAll);
router.post('/', ctrl.create);
router.delete('/:id', ctrl.remove);
export default router;
