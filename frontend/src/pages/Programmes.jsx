import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FileText, Edit, Trash2, Download } from 'lucide-react';
import { programmeService } from '../services/programmeService';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { peut } from '../utils/roles';
import { statutTag } from '../theme';

export default function Programmes() {
  const { user } = useAuth();
  const direction = peut(user, 'programmes.gerer');
  const [programmes, setProgrammes] = useState([]);

  const load = () => programmeService.getAll().then(({ data }) => setProgrammes(data));
  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    if (!confirm('Supprimer ce programme ?')) return;
    await programmeService.remove(id);
    toast.success('Programme supprimé');
    load();
  };

  const handlePDF = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/programmes/${id}/pdf`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `programme-${id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Erreur téléchargement');
    }
  };

  return (
    <div className="space-y-8">
      <div className="page-header">
        <div>
          <p className="eyebrow mb-2">Cultes</p>
          <h1 className="page-title">Programmes de culte</h1>
          <p className="page-subtitle">Planifiez le déroulement de vos cultes</p>
        </div>
        {direction && <Link to="/programmes/nouveau" className="btn-primary">
          <Plus size={16} /> Nouveau programme
        </Link>}
      </div>

      {programmes.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><FileText size={28} /></div>
          <h3 className="section-title mb-1">Aucun programme</h3>
          <p className="muted mb-6">Créez votre premier programme de culte</p>
          {direction && <Link to="/programmes/nouveau" className="btn-primary mx-auto"><Plus size={16} /> Créer</Link>}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {programmes.map((p) => (
            <div key={p._id} className="card card-hover">
              <div className="flex items-start justify-between mb-3">
                <div className="date-tile w-14 h-14">
                  <span className="text-[10px] font-semibold uppercase tracking-wider">{new Date(p.date).toLocaleDateString('fr-FR', { month: 'short' })}</span>
                  <span className="font-display text-xl font-semibold leading-none text-cream-50">{new Date(p.date).getDate()}</span>
                </div>
                <span className={statutTag[p.statut] || 'tag-muted'}>{p.statut}</span>
              </div>
              <h3 className="font-semibold text-cream-50 mb-1">{p.titre}</h3>
              {p.theme && <p className="text-sm text-coral-300 mb-1 italic">« {p.theme} »</p>}
              <p className="text-sm text-cream-400 mb-3">
                {p.items?.length || 0} élément(s) • {p.heureDebut || 'Horaire à définir'}
              </p>
              <div className="flex gap-2">
                <Link to={`/programmes/${p._id}`} className="btn-secondary btn-sm flex-1 justify-center">Voir</Link>
                {direction && <Link to={`/programmes/${p._id}/modifier`} className="btn-secondary btn-sm"><Edit size={14} /></Link>}
                <button onClick={() => handlePDF(p._id)} className="btn-secondary btn-sm"><Download size={14} /></button>
                {direction && <button onClick={() => handleDelete(p._id)} className="btn-danger btn-sm"><Trash2 size={14} /></button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}