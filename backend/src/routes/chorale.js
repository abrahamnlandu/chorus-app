import { Router } from 'express';
import * as ctrl from '../controllers/messageController.js';
import { protect } from '../middlewares/auth.js';

/**
 * Discussions des membres :
 *  - general       : les deux chorales ;
 *  - voix          : membres de la chorale voix (et la direction) ;
 *  - instrumentale : membres de la chorale instrumentale (et la direction).
 */
const CANAUX = { general: null, voix: 'Voix', instrumentale: 'Instrumentale' };

const router = Router();
router.use(protect, (req, res, next) => {
  const canal = req.query.canal || req.body?.canal || 'general';
  if (!(canal in CANAUX)) return res.status(404).json({ message: 'Discussion introuvable' });
  const chorale = CANAUX[canal];
  if (chorale && !(req.user.choralesConcernees || []).includes(chorale)) {
    return res.status(403).json({ message: `Cette discussion est réservée à la chorale ${canal}` });
  }
  req.canal = canal;
  next();
});
router.get('/', ctrl.getAll);
router.post('/', ctrl.create);
router.delete('/:id', ctrl.remove);
export default router;
