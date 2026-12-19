import Seance from '../models/Seance.js';
import Soumission from '../models/Soumission.js';
import Devoir from '../models/Devoir.js';
import Choriste from '../models/Choriste.js';
import DemandePartition from '../models/DemandePartition.js';
import Message from '../models/Message.js';
import MessagePrive from '../models/MessagePrive.js';
import { peut } from '../config/permissions.js';
import { concerne } from './devoirController.js';

const aujourdhui = () => {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
};
const plusJours = (d, n) => { const x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x; };

/** Ce qui attend l'utilisateur connecté (badges de la navigation, tableau de bord) */
export const resume = async (req, res) => {
  const u = req.user;
  const now = aujourdhui();
  const dans14 = plusJours(now, 14);
  const out = {};

  out.prochainesSeances = await Seance.find({ date: { $gte: now }, statut: { $ne: 'Annulée' } })
    .populate('dirigeant', 'nom').populate('pointeur', 'nom').sort({ date: 1, type: -1 }).limit(4);

  // Dirigeant : séances confiées, réponses attendues
  if (peut(u, 'planning.repondre')) {
    out.mesSeances = await Seance.countDocuments({ date: { $gte: now }, dirigeant: u.id, statut: { $ne: 'Annulée' } });
    out.reponsesAttendues = await Seance.countDocuments({ date: { $gte: now }, dirigeant: u.id, statut: 'En attente de réponse' });
    out.remplacements = await Seance.countDocuments({ date: { $gte: now }, statut: 'Remplaçant à désigner' });
  }

  // Dirigeant responsable : ce qu'il reste à organiser
  if (peut(u, 'planning.organiser')) {
    out.seancesAAffecter = await Seance.countDocuments({ date: { $gte: now, $lte: dans14 }, statut: 'À affecter' });
    out.remplacements = await Seance.countDocuments({ date: { $gte: now }, statut: 'Remplaçant à désigner' });
    out.volontairesProposes = await Seance.countDocuments({ date: { $gte: now }, statut: { $in: ['Remplaçant à désigner', 'À affecter'] }, 'volontaires.0': { $exists: true } });
    out.sansReponse = await Seance.countDocuments({ date: { $gte: now, $lte: dans14 }, statut: 'En attente de réponse' });
  }

  if (peut(u, 'salon.acceder')) {
    const depuis = req.query.messagesDepuis ? new Date(req.query.messagesDepuis) : new Date(0);
    out.nouveauxMessages = await Message.countDocuments({ canal: 'dirigeants', createdAt: { $gt: depuis }, auteur: { $ne: u.id } });
  }

  // Messagerie : messages privés non lus et nouveaux messages de la discussion de la chorale
  out.messagesPrivesNonLus = await MessagePrive.countDocuments({ a: u.id, lu: false });
  {
    const depuis = req.query.choraleDepuis ? new Date(req.query.choraleDepuis) : new Date(Date.now() - 7 * 86400000);
    out.nouveauxMessagesChorale = await Message.countDocuments({ canal: 'chorale', createdAt: { $gt: depuis }, auteur: { $ne: u.id } });
  }

  // Gestionnaire des partitions : séances passées sans liste de cantiques chantés
  if (peut(u, 'seances.publier')) {
    out.comptesRendusAPublier = await Seance.countDocuments({
      date: { $gte: plusJours(now, -21), $lte: now }, statut: { $ne: 'Annulée' }, 'compteRendu.publieLe': null
    });
  }

  // Devoirs à corriger : seulement les rendus que ce dirigeant peut voir
  if (peut(u, 'devoirs.donner')) {
    const aCorriger = await Soumission.find({ statut: 'À corriger' }).select('destinataire devoir envoyePar').populate('devoir', 'creePar').lean();
    out.aCorriger = aCorriger.filter((s) => {
      if (['responsable', 'admin'].includes(u.role)) return true;
      const mode = s.destinataire?.mode || 'tous';
      if (mode === 'tous' || String(s.envoyePar) === u.id) return true;
      if (mode === 'auteur') return String(s.devoir?.creePar) === u.id;
      return String(s.destinataire?.user) === u.id;
    }).length;
  }

  if (peut(u, 'demandes.creer')) {
    out.demandesPretes = await DemandePartition.countDocuments({ de: u.id, statut: 'Prête', pourLe: { $gte: now } });
  }
  if (peut(u, 'demandes.traiter')) {
    out.demandesEnAttente = await DemandePartition.countDocuments({
      ...(u.role !== 'admin' && { a: u.id }),
      statut: { $in: ['Envoyée', 'Lue', 'En préparation'] }
    });
  }

  // Liste de présence confiée par le responsable
  if (u.delegations?.includes('presences')) {
    out.pointagesConfies = await Seance.countDocuments({ date: { $gte: now, $lte: plusJours(now, 7) }, pointeur: u.id, statut: { $ne: 'Annulée' } });
  }

  // Choriste (y compris le gestionnaire des partitions) : devoirs à rendre
  if (!peut(u, 'devoirs.donner')) {
    const c = u.choristeId ? await Choriste.findById(u.choristeId) : null;
    if (c) {
      const devoirs = await Devoir.find({ statut: 'Ouvert' });
      const miens = devoirs.filter((d) => concerne(d, c));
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
