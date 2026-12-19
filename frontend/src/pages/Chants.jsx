import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Music, Music2, Clock, Pencil, FileText } from 'lucide-react';
import { chantService } from '../services/chantService';
import { useAuth } from '../context/AuthContext';
import { peutGererRepertoire } from '../utils/roles';
import { PageHeader, EmptyState } from '../components/ui';
import Loader from '../components/Loader';

const CATEGORIES = ['Entrée', 'Offertoire', 'Communion', 'Sortie', 'Louange', 'Adoration', 'Autre'];

export default function Chants() {
  const { user } = useAuth();
  const gestion = peutGererRepertoire(user);
  const [chants, setChants] = useState(null);
  const [search, setSearch] = useState('');
  const [categorie, setCategorie] = useState('');
  const [avecPdf, setAvecPdf] = useState(false);

  useEffect(() => {
    chantService.getAll(categorie ? { categorie } : {}).then(({ data }) => setChants(data));
  }, [categorie]);

  const filtered = (chants || []).filter((c) =>
    `${c.numero || ''} ${c.titre} ${c.compositeur || ''} ${c.auteur || ''}`.toLowerCase().includes(search.toLowerCase())
    && (!avecPdf || c.partitions?.length)
  );
  const totalPdf = (chants || []).filter((c) => c.partitions?.length).length;

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Musique" title="Répertoire"
        subtitle={chants ? `${chants.length} cantique${chants.length > 1 ? 's' : ''}, dont ${totalPdf} avec partition.` : 'Les cantiques de la chorale.'}>
        {gestion && <Link to="/chants/nouveau" className="btn-primary"><Plus size={16} /> Nouveau cantique</Link>}
      </PageHeader>

      <div className="card flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-navy-400" size={18} />
          <input className="input pl-11" placeholder="Rechercher par titre, numéro ou compositeur…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input lg:w-52" value={categorie} onChange={(e) => setCategorie(e.target.value)}>
          <option value="">Toutes les catégories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-cream-300 cursor-pointer whitespace-nowrap">
          <input type="checkbox" checked={avecPdf} onChange={(e) => setAvecPdf(e.target.checked)} /> Avec partition
        </label>
      </div>

      {chants === null ? <Loader /> : filtered.length === 0 ? (
        <EmptyState icon={Music} title="Aucun cantique" text={chants.length ? 'Aucun résultat pour cette recherche.' : 'Ajoutez les cantiques du répertoire de la chorale.'}>
          {gestion && !chants.length && <Link to="/chants/nouveau" className="btn-primary"><Plus size={16} /> Ajouter un cantique</Link>}
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <div key={c._id} className="card card-hover flex flex-col">
              <div className="flex items-start justify-between mb-3">
                <div className="tile-coral w-10 h-10">
                  {c.numero ? <span className="font-display text-sm font-semibold">{c.numero}</span> : <Music size={18} />}
                </div>
                <span className="tag-coral">{c.categorie}</span>
              </div>
              <Link to={`/chants/${c._id}`} className="font-semibold text-cream-50 hover:text-coral-300 transition-colors leading-snug">{c.titre}</Link>
              {c.compositeur && <p className="text-sm text-cream-400 mt-1">{c.compositeur}</p>}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-cream-400 mt-3">
                {c.tonalite && <span className="inline-flex items-center gap-1"><Music2 size={12} /> {c.tonalite}</span>}
                {c.duree && <span className="inline-flex items-center gap-1"><Clock size={12} /> {c.duree} min</span>}
                {c.partitions?.length > 0 && <span className="inline-flex items-center gap-1 text-sage-300"><FileText size={12} /> {c.partitions.length} partition{c.partitions.length > 1 ? 's' : ''}</span>}
              </div>
              <div className="flex-1" />
              <div className="mt-4">
                <div className="flex justify-between text-xs text-cream-400 mb-1"><span>Maîtrise</span><span>{c.maitrise || 0}%</span></div>
                <div className="progress h-1.5"><div className="progress-bar" style={{ width: `${c.maitrise || 0}%` }} /></div>
              </div>
              <div className="flex gap-2 mt-5 pt-4 divider">
                <Link to={`/chants/${c._id}`} className="btn-secondary btn-sm flex-1 justify-center">Ouvrir</Link>
                {gestion && <Link to={`/chants/${c._id}/modifier`} className="icon-btn" title="Modifier"><Pencil size={16} /></Link>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
