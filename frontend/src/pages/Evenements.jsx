import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Calendar, Trash2, Edit, Clock, MapPin, Music } from 'lucide-react';
import { evenementService } from '../services/evenementService';
import { typeTag, sectionTag } from '../theme';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { peut } from '../utils/roles';


export default function Evenements() {
  const { user } = useAuth();
  const direction = peut(user, 'evenements.gerer');
  const [events, setEvents] = useState([]);

  const load = () => evenementService.getAll().then(({ data }) => setEvents(data));
  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    if (!confirm('Supprimer cet événement ?')) return;
    await evenementService.remove(id);
    toast.success('Événement supprimé');
    load();
  };

  const upcoming = events.filter((e) => new Date(e.date) >= new Date());
  const past = events.filter((e) => new Date(e.date) < new Date());

  const EventCard = ({ e }) => (
    <div className="card card-hover">
      <div className="flex items-start justify-between mb-3">
        <div className="date-tile w-14 h-14">
          <span className="text-[10px] font-semibold uppercase tracking-wider">{new Date(e.date).toLocaleDateString('fr-FR', { month: 'short' })}</span>
          <span className="font-display text-xl font-semibold leading-none text-cream-50">{new Date(e.date).getDate()}</span>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className={typeTag[e.type] || 'tag-muted'}>{e.type}</span>
          {e.section && e.section !== 'Toute la chorale' && <span className={sectionTag[e.section] || 'tag-muted'}>{e.section === 'Voix' ? 'Chorale voix' : 'Chorale instrumentale'}</span>}
        </div>
      </div>
      <h3 className="font-semibold text-cream-50 mb-1">{e.titre}</h3>
      <div className="space-y-1 text-sm text-cream-400 mb-3">
        {e.heureDebut && <p className="flex items-center gap-2"><Clock size={14} className="text-navy-400" /> {e.heureDebut}{e.heureFin && ` - ${e.heureFin}`}</p>}
        {e.lieu && <p className="flex items-center gap-2"><MapPin size={14} className="text-navy-400" /> {e.lieu}</p>}
        {e.chantsPrevus?.length > 0 && <p className="flex items-center gap-2"><Music size={14} className="text-navy-400" /> {e.chantsPrevus.length} chant{e.chantsPrevus.length > 1 ? 's' : ''}</p>}
      </div>
      {e.description && <p className="text-sm text-cream-300 mb-3 line-clamp-2">{e.description}</p>}
      <div className="flex gap-2">
        {direction && (<>
        <Link to={`/evenements/${e._id}/modifier`} className="btn-secondary btn-sm flex-1 justify-center"><Edit size={14} /> Modifier</Link>
        <button onClick={() => handleDelete(e._id)} className="btn-danger btn-sm"><Trash2 size={14} /></button>
        </>)}
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="page-header">
        <div>
          <p className="eyebrow mb-2">Agenda</p>
          <h1 className="page-title">Événements</h1>
          <p className="page-subtitle">Cultes, répétitions et concerts</p>
        </div>
        {direction && <Link to="/evenements/nouveau" className="btn-primary"><Plus size={16} /> Nouvel événement</Link>}
      </div>

      {events.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Calendar size={28} /></div>
          <h3 className="section-title mb-1">Aucun événement</h3>
          <p className="muted mb-6">Planifiez vos cultes et répétitions</p>
          {direction && <Link to="/evenements/nouveau" className="btn-primary mx-auto"><Plus size={16} /> Créer un événement</Link>}
        </div>
      ) : (
        <>
          {upcoming.length > 0 && (
            <div>
              <h2 className="section-title mb-3">À venir ({upcoming.length})</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {upcoming.map((e) => <EventCard key={e._id} e={e} />)}
              </div>
            </div>
          )}
          {past.length > 0 && (
            <div>
              <h2 className="section-title mb-3">Passés ({past.length})</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 opacity-75">
                {past.map((e) => <EventCard key={e._id} e={e} />)}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}