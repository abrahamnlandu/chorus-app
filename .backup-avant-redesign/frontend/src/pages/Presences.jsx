import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ClipboardCheck, Trash2 } from 'lucide-react';
import { presenceService } from '../services/presenceService';
import toast from 'react-hot-toast';

const typeColors = {
  Culte: 'bg-purple-100 text-purple-800',
  Répétition: 'bg-blue-100 text-blue-800',
  'Répétition générale': 'bg-amber-100 text-amber-800',
  Autre: 'bg-gray-100 text-gray-800'
};

export default function Presences() {
  const [presences, setPresences] = useState([]);

  const load = () => presenceService.getAll().then(({ data }) => setPresences(data));
  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    if (!confirm('Supprimer ce pointage ?')) return;
    await presenceService.remove(id);
    toast.success('Pointage supprimé');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Feuilles de présence</h1>
          <p className="text-gray-500">Historique des pointages</p>
        </div>
        <Link to="/presences/nouveau" className="btn-primary">
          <Plus size={16} /> Nouveau pointage
        </Link>
      </div>

      {presences.length === 0 ? (
        <div className="card text-center py-16">
          <ClipboardCheck className="mx-auto text-gray-300 mb-4" size={48} />
          <h3 className="text-lg font-semibold mb-1">Aucun pointage</h3>
          <p className="text-gray-500 mb-6">Commencez par créer une feuille de présence</p>
          <Link to="/presences/nouveau" className="btn-primary mx-auto">
            <Plus size={16} /> Créer un pointage
          </Link>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Date</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Type</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Présents</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Absents</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Excuses</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {presences.map((p) => (
                <tr key={p._id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <Link to={`/presences/${p._id}`} className="font-medium text-primary-600 hover:underline">
                      {new Date(p.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}
                    </Link>
                  </td>
                  <td className="py-3 px-4"><span className={`badge ${typeColors[p.type]}`}>{p.type}</span></td>
                  <td className="py-3 px-4 text-sm text-emerald-700 font-medium">{p.choristesPresents.length}</td>
                  <td className="py-3 px-4 text-sm text-red-700 font-medium">{p.choristesAbsents.length}</td>
                  <td className="py-3 px-4 text-sm text-amber-700 font-medium">{p.choristesExcuses.length}</td>
                  <td className="py-3 px-4 text-right">
                    <button onClick={() => handleDelete(p._id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}