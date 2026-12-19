import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, Edit } from 'lucide-react';
import { programmeService } from '../services/programmeService';
import Loader from '../components/Loader';
import { statutTag } from '../theme';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { peut } from '../utils/roles';

export default function ProgrammeDetail() {
  const { user } = useAuth();
  const direction = peut(user, 'programmes.gerer');
  const { id } = useParams();
  const [p, setP] = useState(null);

  useEffect(() => {
    programmeService.getOne(id).then(({ data }) => setP(data));
  }, [id]);

  const handlePDF = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/programmes/${id}/pdf`, { headers: { Authorization: `Bearer ${token}` } });
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `programme-${id}.pdf`;
      a.click();
    } catch { toast.error('Erreur'); }
  };

  if (!p) return <Loader />;

  const items = [...(p.items || [])].sort((a, b) => (a.ordre || 0) - (b.ordre || 0));

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <Link to="/programmes" className="back-link">
          <ArrowLeft size={16} /> Retour
        </Link>
        <div className="flex gap-2">
          <button onClick={handlePDF} className="btn-secondary"><Download size={16} /> PDF</button>
          {direction && <Link to={`/programmes/${id}/modifier`} className="btn-primary"><Edit size={16} /> Modifier</Link>}
        </div>
      </div>

      <div className="card">
        <h1 className="page-title">{p.titre}</h1>
        <p className="page-subtitle capitalize">
          {new Date(p.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          {p.heureDebut && ` • ${p.heureDebut}`}{p.heureFin && ` - ${p.heureFin}`}
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          <span className={statutTag[p.statut] || 'tag-muted'}>{p.statut}</span>
        </div>
        {p.theme && (
          <div className="mt-5 p-4 rounded-xl bg-coral-500/10 border border-coral-500/25">
            <p className="eyebrow mb-1">Thème</p>
            <p className="font-display text-lg text-cream-50">{p.theme}</p>
          </div>
        )}
        {p.verset && (
          <div className="mt-3 pl-4 border-l-2 border-cream-300/40 italic text-cream-300">
            « {p.verset} »
          </div>
        )}
        <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
          {p.predicteur && <div><span className="text-cream-400">Prédicateur :</span> <strong className="text-cream-100">{p.predicteur}</strong></div>}
          {p.conducteur && <div><span className="text-cream-400">Conducteur :</span> <strong className="text-cream-100">{p.conducteur}</strong></div>}
        </div>
      </div>

      <div className="card">
        <h2 className="section-title mb-4">Déroulement du culte</h2>
        <div className="space-y-3">
          {items.map((it, idx) => (
            <div key={idx} className="surface flex gap-4 p-4">
              <div className="w-8 h-8 shrink-0 rounded-full bg-coral-500/15 text-coral-300 ring-1 ring-coral-500/30 flex items-center justify-center font-display font-semibold">{idx + 1}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-cream-50">{it.titre || it.chantId?.titre || it.type}</h3>
                  <span className="tag-muted">{it.type}</span>
                </div>
                {it.description && <p className="text-sm text-cream-300">{it.description}</p>}
                {it.responsable && <p className="text-xs text-cream-400 mt-1">Par {it.responsable}</p>}
                {it.chantId?.paroles && (
                  <details className="mt-2">
                    <summary className="text-sm text-coral-400 cursor-pointer">Voir les paroles</summary>
                    <pre className="mt-2 text-sm text-cream-300 whitespace-pre-wrap font-sans">{it.chantId.paroles}</pre>
                  </details>
                )}
              </div>
              {it.duree && <div className="text-xs text-cream-400 whitespace-nowrap">{it.duree} min</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}