import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Music, Music2, Clock, Pencil, Trash2 } from 'lucide-react';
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
    <div className="space-y-8">
      <div className="page-header">
        <div>
          <p className="eyebrow mb-2">Répertoire</p>
          <h1 className="page-title">Répertoire de chants</h1>
          <p className="page-subtitle">{chants.length} chant{chants.length > 1 ? 's' : ''}</p>
        </div>
        <Link to="/chants/nouveau" className="btn-primary">
          <Plus size={16} /> Nouveau chant
        </Link>
      </div>

      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-navy-400" size={18} />
            <input className="input pl-11" placeholder="Rechercher..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="input sm:w-48" value={categorie} onChange={(e) => setCategorie(e.target.value)}>
            <option value="">Toutes catégories</option>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Music size={28} /></div>
          <h3 className="section-title mb-1">Aucun chant</h3>
          <p className="muted mb-6">Ajoutez les chants de votre répertoire</p>
          <Link to="/chants/nouveau" className="btn-primary mx-auto"><Plus size={16} /> Ajouter un chant</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <div key={c._id} className="card card-hover">
              <div className="flex items-start justify-between mb-2">
                <div className="tile-coral w-10 h-10">
                  <Music size={20} />
                </div>
                <span className="tag-coral">{c.categorie}</span>
              </div>
              <h3 className="font-semibold text-cream-50 mb-1">{c.titre}</h3>
              {c.compositeur && <p className="text-sm text-cream-400 mb-3">Par {c.compositeur}</p>}
              <div className="flex items-center gap-2 text-xs text-cream-400 mb-3">
                {c.tonalite && <span className="inline-flex items-center gap-1"><Music2 size={12} /> {c.tonalite}</span>}
                {c.duree && <span className="inline-flex items-center gap-1"><Clock size={12} /> {c.duree} min</span>}
              </div>
              {c.maitrise !== undefined && (
                <div className="mb-3">
                  <div className="flex justify-between text-xs text-cream-400 mb-1">
                    <span>Maîtrise</span>
                    <span>{c.maitrise}%</span>
                  </div>
                  <div className="progress h-1.5">
                    <div className="progress-bar" style={{ width: `${c.maitrise}%` }} />
                  </div>
                </div>
              )}
              <div className="flex gap-2 mt-5 pt-4 divider">
                <Link to={`/chants/${c._id}`} className="btn-secondary btn-sm flex-1 justify-center">Voir le chant</Link>
                <Link to={`/chants/${c._id}/modifier`} className="icon-btn" title="Modifier"><Pencil size={16} /></Link>
                <button onClick={() => handleDelete(c._id)} className="icon-btn-danger" title="Supprimer"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}