import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Users, Phone, Mail, Pencil, Trash2 } from 'lucide-react';
import { choristeService } from '../services/choristeService';
import ChoristeForm from '../components/ChoristeForm';
import toast from 'react-hot-toast';
import { PUPITRES, pupitreTag, initiale } from '../theme';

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

  const openNew = () => { setEditing(null); setShowForm(true); };

  return (
    <div className="space-y-8">
      <div className="page-header">
        <div>
          <p className="eyebrow mb-2">Membres</p>
          <h1 className="page-title">Choristes</h1>
          <p className="page-subtitle">{choristes.length} choriste{choristes.length > 1 ? 's' : ''} enregistré{choristes.length > 1 ? 's' : ''}</p>
        </div>
        <button onClick={openNew} className="btn-primary">
          <Plus size={16} /> Nouveau choriste
        </button>
      </div>

      {/* Filtres */}
      <div className="card flex flex-col lg:flex-row gap-4 lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-navy-400" size={18} />
          <input
            className="input pl-11"
            placeholder="Rechercher un choriste..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="segmented">
          <button onClick={() => setFilter('')} className={`segment ${!filter ? 'segment-active' : ''}`}>Tous</button>
          {PUPITRES.map((p) => (
            <button key={p} onClick={() => setFilter(p)} className={`segment ${filter === p ? 'segment-active' : ''}`}>{p}</button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Users size={28} /></div>
          <h3 className="section-title mb-1">Aucun choriste</h3>
          <p className="muted mb-6">Ajoutez les choristes de votre communauté</p>
          <button onClick={openNew} className="btn-primary mx-auto"><Plus size={16} /> Ajouter un choriste</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <div key={c._id} className={`card card-hover flex flex-col ${!c.actif ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between mb-4">
                <Link to={`/choristes/${c._id}`} className="flex items-center gap-3 min-w-0">
                  <div className="avatar w-12 h-12 text-lg">{initiale(c.nom)}</div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-cream-50 truncate">{c.genre} {c.prenom} {c.nom}</h3>
                    <span className={`${pupitreTag[c.pupitre]} mt-1`}>{c.pupitre}</span>
                  </div>
                </Link>
                {!c.actif && <span className="tag-muted">Inactif</span>}
              </div>
              <div className="space-y-1.5 text-sm text-cream-400 flex-1">
                {c.telephone && <p className="flex items-center gap-2"><Phone size={14} className="text-navy-400" /> {c.telephone}</p>}
                {c.email && <p className="flex items-center gap-2 truncate"><Mail size={14} className="text-navy-400 shrink-0" /> {c.email}</p>}
              </div>
              <div className="flex gap-2 mt-5 pt-4 divider">
                <Link to={`/choristes/${c._id}`} className="btn-secondary btn-sm flex-1 justify-center">Voir la fiche</Link>
                <button onClick={() => { setEditing(c); setShowForm(true); }} className="icon-btn" title="Modifier"><Pencil size={16} /></button>
                <button onClick={() => handleDelete(c._id, c.nom)} className="icon-btn-danger" title="Supprimer"><Trash2 size={16} /></button>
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
