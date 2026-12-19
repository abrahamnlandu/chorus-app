import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, Edit } from 'lucide-react';
import { programmeService } from '../services/programmeService';
import toast from 'react-hot-toast';

export default function ProgrammeDetail() {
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

  if (!p) return <p>Chargement...</p>;

  const items = [...(p.items || [])].sort((a, b) => (a.ordre || 0) - (b.ordre || 0));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <Link to="/programmes" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900">
          <ArrowLeft size={18} /> Retour
        </Link>
        <div className="flex gap-2">
          <button onClick={handlePDF} className="btn-secondary"><Download size={16} /> PDF</button>
          <Link to={`/programmes/${id}/modifier`} className="btn-primary"><Edit size={16} /> Modifier</Link>
        </div>
      </div>

      <div className="card">
        <h1 className="text-2xl font-bold text-gray-900">{p.titre}</h1>
        <p className="text-gray-500 mt-1">
          {new Date(p.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          {p.heureDebut && ` • ${p.heureDebut}`}{p.heureFin && ` - ${p.heureFin}`}
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          <span className="badge bg-primary-100 text-primary-700">{p.statut}</span>
        </div>
        {p.theme && (
          <div className="mt-4 p-4 bg-primary-50 rounded-lg">
            <p className="text-xs font-semibold text-primary-700 mb-1">THÈME</p>
            <p className="font-medium text-primary-900">{p.theme}</p>
          </div>
        )}
        {p.verset && (
          <div className="mt-3 p-4 bg-gray-50 rounded-lg italic text-gray-700">
            "{p.verset}"
          </div>
        )}
        <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
          {p.predicateur && <div><span className="text-gray-500">Prédicateur:</span> <strong>{p.predicateur}</strong></div>}
          {p.conducteur && <div><span className="text-gray-500">Conducteur:</span> <strong>{p.conducteur}</strong></div>}
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold mb-4">Déroulement du culte</h2>
        <div className="space-y-3">
          {items.map((it, idx) => (
            <div key={idx} className="flex gap-4 p-3 border-l-4 border-primary-500 bg-gray-50 rounded-r-lg">
              <div className="text-primary-700 font-bold text-lg">{idx + 1}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-gray-900">{it.titre || it.chantId?.titre || it.type}</h3>
                  <span className="badge bg-white border border-gray-200 text-gray-700">{it.type}</span>
                </div>
                {it.description && <p className="text-sm text-gray-600">{it.description}</p>}
                {it.responsable && <p className="text-xs text-gray-500 mt-1">Par {it.responsable}</p>}
                {it.chantId?.paroles && (
                  <details className="mt-2">
                    <summary className="text-sm text-primary-600 cursor-pointer">Voir les paroles</summary>
                    <pre className="mt-2 text-sm text-gray-600 whitespace-pre-wrap font-sans">{it.chantId.paroles}</pre>
                  </details>
                )}
              </div>
              {it.duree && <div className="text-xs text-gray-400">⏱ {it.duree} min</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}