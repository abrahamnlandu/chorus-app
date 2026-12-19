import Seance from '../models/Seance.js';
import Soumission from '../models/Soumission.js';
import Devoir from '../models/Devoir.js';
import DemandePartition from '../models/DemandePartition.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { isDirection } from '../middlewares/auth.js';

const aujourdhui = () => {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
};

/** Ce qui attend l'utilisateur connecté (badges de la navigation, tableau de bord) */
export const resume = async (req, res) => {
  const now = aujourdhui();
  const dans7 = new Date(now); dans7.setUTCDate(now.getUTCDate() + 7);
  const out = {};

  out.prochainesSeances = await Seance.find({ date: { $gte: now }, statut: { $ne: 'Annulée' } })
    .populate('dirigeant', 'nom').sort({ date: 1, type: -1 }).limit(4);

  if (isDirection(req.user)) {
    out.aCorriger = await Soumission.countDocuments({ statut: 'À corriger' });
    out.remplacements = await Seance.countDocuments({ date: { $gte: now }, statut: 'Remplaçant recherché' });
    out.seancesSansDirigeant = await Seance.countDocuments({ date: { $gte: now, $lte: dans7 }, statut: 'À pourvoir' });
    out.mesSeances = await Seance.countDocuments({ date: { $gte: now }, dirigeant: req.user.id });
    const depuis = req.query.messagesDepuis ? new Date(req.query.messagesDepuis) : new Date(0);
    out.nouveauxMessages = await Message.countDocuments({ createdAt: { $gt: depuis }, auteur: { $ne: req.user.id } });
    out.demandesPretes = await DemandePartition.countDocuments({ de: req.user.id, statut: 'Prête', pourLe: { $gte: now } });
  }

  if (req.user.role === 'partitions' || req.user.role === 'admin') {
    out.demandesEnAttente = await DemandePartition.countDocuments({
      ...(req.user.role === 'partitions' && { a: req.user.id }),
      statut: { $in: ['Envoyée', 'Lue', 'En préparation'] }
    });
  }

  if (req.user.role === 'choriste') {
    const u = await User.findById(req.user.id).populate('choristeId');
    const c = u?.choristeId;
    if (c) {
      const devoirs = await Devoir.find({ statut: 'Ouvert' });
      const miens = devoirs.filter((d) => {
        const cibles = d.pupitres?.length ? d.pupitres : ['Tous'];
        return cibles.includes('Tous') || cibles.includes(c.section === 'Instrumentale' ? 'Instruments' : c.pupitre);
      });
      const soumissions = await Soumission.find({ choriste: c._id, devoir: { $in: miens.map((d) => d._id) } });
      out.devoirsARendre = miens.filter((d) => {
        const s = soumissions.find((x) => String(x.devoir) === String(d._id));
        return !s || s.statut === 'À reprendre';
      }).length;
    } else {
      out.devoirsARendre = 0;
    }
  }

  res.json(out);
};
