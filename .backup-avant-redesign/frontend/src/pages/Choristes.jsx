import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Users } from 'lucide-react';
import { choristeService } from '../services/choristeService';
import ChoristeForm from '../components/ChoristeForm';
import toast from 'react-hot-toast';

const PUPITRES = ['Soprano', 'Alto', 'Tenor', 'Basse'];
const pupitreColors = {
  Soprano: 'bg-pink-100 text-pink-800',
  Alto: 'bg-purple-100 text-purple-800',
  Tenor: 'bg-blue-100 text-blue-800',
  Basse: 'bg-emerald-100 text-emerald-800'
};

export default function Choristes() {
  const [choristes, setChoristes] = useState([]);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    const { data } = await choristeService.getAll(filter ? { pupitre: filter } : {});
    setChoristes(data);
  };

  useEffect(() => { load(); }, [filter]);

  const handleDelete = async (id, nom) => {
    if (!confirm(`Supprimer ${nom} ?`)) return;
    await choristeService.remove(id);
    toast.success('Choriste supprimé');
    load();
  };

  const filtered = choristes.filter((c) =>
    `${c.nom} ${c.prenom || ''}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Choristes</h1>
          <p className="text-gray-500">{choristes.length} choriste{choristes.length > 1 ? 's' : ''} enregistré{choristes.length > 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn-primary">
          <Plus size={16} /> Nouveau choriste
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              className="input pl-10"
              placeholder="Rechercher un choriste..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setFilter('')}
              className={`px-3 py-2 rounded-lg text-sm font-medium ${!filter ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700'}`}
            >
              Tous
            </button>
            {PUPITRES.map((p) => (
              <button
                key={p}
                onClick={() => setFilter(p)}
                className={`px-3 py-2 rounded-lg text-sm font-medium ${filter === p ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700'}`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="card">
          <div className="text-center py-16">
            <Users className="mx-auto text-gray-300 mb-4" size={48} />
            <h3 className="text-lg font-semibold text-gray-900 mb-1">Aucun choriste</h3>
            <p className="text-gray-500 mb-6">Ajoutez les choristes de votre communauté</p>
            <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn-primary mx-auto">
              <Plus size={16} /> Ajouter un choriste
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <div key={c._id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-100 to-primary-200 text-primary-700 flex items-center justify-center font-bold text-lg">
                    {c.nom.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{c.genre} {c.nom}</h3>
                    <span className={`badge ${pupitreColors[c.pupitre]}`}>{c.pupitre}</span>
                  </div>
                </div>
                {!c.actif && <span className="badge bg-gray-100 text-gray-600">Inactif</span>}
              </div>
              {c.telephone && <p className="text-sm text-gray-500 mb-1">📞 {c.telephone}</p>}
              {c.email && <p className="text-sm text-gray-500 mb-3">✉️ {c.email}</p>}
              <div className="flex gap-2 mt-4">
                <Link to={`/choristes/${c._id}`} className="btn-secondary flex-1 justify-center text-sm">Voir</Link>
                <button onClick={() => { setEditing(c); setShowForm(true); }} className="btn-secondary flex-1 justify-center text-sm">Modifier</button>
                <button onClick={() => handleDelete(c._id, c.nom)} className="btn-danger text-sm px-3">🗑</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <ChoristeForm
          choriste={editing}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); load(); }}
        />
      )}
    </div>
  );
}