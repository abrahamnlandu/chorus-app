import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Music } from 'lucide-react';
import { chantService } from '../services/chantService';
import toast from 'react-hot-toast';

export default function Chants() {
  const [chants, setChants] = useState([]);
  const [search, setSearch] = useState('');
  const [categorie, setCategorie] = useState('');

  const load = () => chantService.getAll(categorie ? { categorie } : {}).then(({ data }) => setChants(data));
  useEffect(() => { load(); }, [categorie]);

  const handleDelete = async (id) => {
    if (!confirm('Supprimer ce chant ?')) return;
    await chantService.remove(id);
    toast.success('Chant supprimé');
    load();
  };

  const filtered = chants.filter((c) =>
    `${c.titre} ${c.compositeur || ''}`.toLowerCase().includes(search.toLowerCase())
  );

  const categories = ['Entrée', 'Offertoire', 'Communion', 'Sortie', 'Louange', 'Adoration', 'Autre'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Répertoire de chants</h1>
          <p className="text-gray-500">{chants.length} chant{chants.length > 1 ? 's' : ''}</p>
        </div>
        <Link to="/chants/nouveau" className="btn-primary">
          <Plus size={16} /> Nouveau chant
        </Link>
      </div>

      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input className="input pl-10" placeholder="Rechercher..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="input sm:w-48" value={categorie} onChange={(e) => setCategorie(e.target.value)}>
            <option value="">Toutes catégories</option>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center py-16">
          <Music className="mx-auto text-gray-300 mb-4" size={48} />
          <h3 className="text-lg font-semibold mb-1">Aucun chant</h3>
          <p className="text-gray-500 mb-6">Ajoutez les chants de votre répertoire</p>
          <Link to="/chants/nouveau" className="btn-primary mx-auto"><Plus size={16} /> Ajouter un chant</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <div key={c._id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-2">
                <div className="w-10 h-10 rounded-lg bg-primary-100 text-primary-700 flex items-center justify-center">
                  <Music size={20} />
                </div>
                <span className="badge bg-primary-50 text-primary-700">{c.categorie}</span>
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{c.titre}</h3>
              {c.compositeur && <p className="text-sm text-gray-500 mb-3">Par {c.compositeur}</p>}
              <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
                {c.tonalite && <span>🎼 {c.tonalite}</span>}
                {c.duree && <span>⏱ {c.duree} min</span>}
              </div>
              {c.maitrise !== undefined && (
                <div className="mb-3">
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Maîtrise</span>
                    <span>{c.maitrise}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-1.5">
                    <div className="bg-primary-500 h-1.5 rounded-full" style={{ width: `${c.maitrise}%` }} />
                  </div>
                </div>
              )}
              <div className="flex gap-2 mt-4">
                <Link to={`/chants/${c._id}`} className="btn-secondary flex-1 justify-center text-sm">Voir</Link>
                <Link to={`/chants/${c._id}/modifier`} className="btn-secondary flex-1 justify-center text-sm">Modifier</Link>
                <button onClick={() => handleDelete(c._id)} className="btn-danger text-sm px-3">🗑</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}