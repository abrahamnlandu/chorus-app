import { useState } from 'react';
import { Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from './Modal';
import { choristeService } from '../services/choristeService';
import { planningService } from '../services/planningService';
import { imprimerFeuillePresence } from '../utils/impression';
import { isoJour, FONCTIONS_DIRIGEANTS } from '../theme';

const NOMS_JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
// Répétition le mardi et le samedi, culte le mercredi, le jeudi et le dimanche
const typeDuJour = (iso) => ([3, 4, 0].includes(new Date(`${iso}T12:00:00`).getDay()) ? 'Culte' : 'Répétition');

/** Feuille de présence vierge, groupée par voix, à imprimer avant une répétition ou un culte */
export default function FeuilleVierge({ onClose }) {
  const [date, setDate] = useState(isoJour());
  const [type, setType] = useState(typeDuJour(isoJour()));
  const [section, setSection] = useState('Voix');
  const [chargement, setChargement] = useState(false);

  const lancer = async (e) => {
    e.preventDefault();
    setChargement(true);
    try {
      const [{ data: choristes }, { data: seances }] = await Promise.all([
        choristeService.appel(),
        planningService.getAll({ debut: date, fin: date })
      ]);
      // La séance prévue au planning donne l'intitulé et le dirigeant
      const s = seances.find((x) => x.type === type && x.section === section && x.statut !== 'Annulée')
        || seances.find((x) => x.type === type && x.statut !== 'Annulée');
      imprimerFeuillePresence({
        date, type, section,
        titre: s?.titre || `${type} du ${NOMS_JOURS[new Date(`${date}T12:00:00`).getDay()]}`,
        dirigeant: s ? [s.dirigeant, ...(s.codirigeants || []).map((c) => c.user)].filter(Boolean).map((d) => d.nom).join(', ') : '',
        // Les dirigeants ne sont pas pointés
        choristes: choristes.filter((c) => c.actif !== false && !FONCTIONS_DIRIGEANTS.includes(c.fonction))
      });
      onClose();
    } catch {
      toast.error('Préparation de la feuille impossible');
    } finally {
      setChargement(false);
    }
  };

  return (
    <Modal title="Feuille de présence à imprimer" onClose={onClose}>
      <form onSubmit={lancer} className="p-6 space-y-4">
        <p className="text-sm text-cream-300">Une feuille vierge, groupée par voix (ou par instrument pour la chorale instrumentale), à cocher à la main pendant la séance. Le dirigeant prévu au planning y figure.</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Date</label>
            <input type="date" className="input" value={date} required onChange={(e) => { setDate(e.target.value); setType(typeDuJour(e.target.value)); }} />
          </div>
          <div>
            <label className="label">Séance</label>
            <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
              <option>Répétition</option>
              <option>Culte</option>
              <option>Répétition générale</option>
              <option>Autre</option>
            </select>
          </div>
        </div>
        <div>
          <label className="label">Qui est pointé</label>
          <select className="input" value={section} onChange={(e) => setSection(e.target.value)}>
            <option value="Voix">Chorale voix</option>
            <option value="Instrumentale">Chorale instrumentale</option>
            <option value="Toute la chorale">Les deux chorales</option>
          </select>
        </div>
        <button type="submit" disabled={chargement} className="btn-primary w-full justify-center">
          <Printer size={16} /> {chargement ? 'Préparation…' : 'Imprimer / PDF'}
        </button>
      </form>
    </Modal>
  );
}
