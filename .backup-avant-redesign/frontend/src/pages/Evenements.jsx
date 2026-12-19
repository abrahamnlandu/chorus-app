import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Calendar, Trash2, Edit } from 'lucide-react';
import { evenementService } from '../services/evenementService';
import toast from 'react-hot-toast';

const typeColors = {
  Culte: 'bg-purple-100 text-purple-800',
  Répétition: 'bg-blue-100 text-blue-800',
  Concert: 'bg-pink-100 text-pink-800',
  'Répétition générale': 'bg-amber-100 text-amber-800',
  Autre: 'bg-gray-100 text-gray-800'
};

export default function Evenements() {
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
    <div className="card hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="w-14 h-14 rounded-lg bg-primary-100 text-primary-700 flex flex-col items-center justify-center">
          <span className="text-xs font-medium">{new Date(e.date).toLocaleDateString('fr-FR', { month: 'short' })}</span>
          <span className="text-xl font-bold leading-none">{new Date(e.date).getDate()}</span>
        </div>
        <span className={`badge ${typeColors[e.type]}`}>{e.type}</span>
      </div>
      <h3 className="font-semibold text-gray-900 mb-1">{e.titre}</h3>
      <div className="space-y-1 text-sm text-gray-500 mb-3">
        {e.heureDebut && <p>🕐 {e.heureDebut}{e.heureFin && ` - ${e.heureFin}`}</p>}
        {e.lieu && <p>📍 {e.lieu}</p>}
        {e.chantsPrevus?.length > 0 && <p>🎵 {e.chantsPrevus.length} chant{e.chantsPrevus.length > 1 ? 's' : ''}</p>}
      </div>
      {e.description && <p className="text-sm text-gray-600 mb-3 line-clamp-2">{e.description}</p>}
      <div className="flex gap-2">
        <Link to={`/evenements/${e._id}/modifier`} className="btn-secondary flex-1 justify-center text-sm"><Edit size={14} /> Modifier</Link>
        <button onClick={() => handleDelete(e._id)} className="btn-danger text-sm px-3"><Trash2 size={14} /></button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Événements</h1>
          <p className="text-gray-500">Cultes, répétitions et concerts</p>
        </div>
        <Link to="/evenements/nouveau" className="btn-primary"><Plus size={16} /> Nouvel événement</Link>
      </div>

      {events.length === 0 ? (
        <div className="card text-center py-16">
          <Calendar className="mx-auto text-gray-300 mb-4" size={48} />
          <h3 className="text-lg font-semibold mb-1">Aucun événement</h3>
          <p className="text-gray-500 mb-6">Planifiez vos cultes et répétitions</p>
          <Link to="/evenements/nouveau" className="btn-primary mx-auto"><Plus size={16} /> Créer un événement</Link>
        </div>
      ) : (
        <>
          {upcoming.length > 0 && (
            <div>
              <h2 className="font-semibold text-gray-900 mb-3">À venir ({upcoming.length})</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {upcoming.map((e) => <EventCard key={e._id} e={e} />)}
              </div>
            </div>
          )}
          {past.length > 0 && (
            <div>
              <h2 className="font-semibold text-gray-900 mb-3">Passés ({past.length})</h2>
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