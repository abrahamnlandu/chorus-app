import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FileText, Edit, Trash2, Download } from 'lucide-react';
import { programmeService } from '../services/programmeService';
import toast from 'react-hot-toast';

export default function Programmes() {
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Programmes de culte</h1>
          <p className="text-gray-500">Planifiez le déroulement de vos cultes</p>
        </div>
        <Link to="/programmes/nouveau" className="btn-primary">
          <Plus size={16} /> Nouveau programme
        </Link>
      </div>

      {programmes.length === 0 ? (
        <div className="card text-center py-16">
          <FileText className="mx-auto text-gray-300 mb-4" size={48} />
          <h3 className="text-lg font-semibold mb-1">Aucun programme</h3>
          <p className="text-gray-500 mb-6">Créez votre premier programme de culte</p>
          <Link to="/programmes/nouveau" className="btn-primary mx-auto"><Plus size={16} /> Créer</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {programmes.map((p) => (
            <div key={p._id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="w-14 h-14 rounded-lg bg-primary-100 text-primary-700 flex flex-col items-center justify-center">
                  <span className="text-xs font-medium">{new Date(p.date).toLocaleDateString('fr-FR', { month: 'short' })}</span>
                  <span className="text-xl font-bold leading-none">{new Date(p.date).getDate()}</span>
                </div>
                <span className={`badge ${
                  p.statut === 'Publié' ? 'bg-emerald-100 text-emerald-700' :
                  p.statut === 'Validé' ? 'bg-blue-100 text-blue-700' :
                  'bg-gray-100 text-gray-700'
                }`}>{p.statut}</span>
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{p.titre}</h3>
              {p.theme && <p className="text-sm text-primary-600 mb-1">🎯 {p.theme}</p>}
              <p className="text-sm text-gray-500 mb-3">
                {p.items?.length || 0} élément(s) • {p.heureDebut || 'Horaire à définir'}
              </p>
              <div className="flex gap-2">
                <Link to={`/programmes/${p._id}`} className="btn-secondary flex-1 justify-center text-sm">Voir</Link>
                <Link to={`/programmes/${p._id}/modifier`} className="btn-secondary text-sm"><Edit size={14} /></Link>
                <button onClick={() => handlePDF(p._id)} className="btn-secondary text-sm"><Download size={14} /></button>
                <button onClick={() => handleDelete(p._id)} className="btn-danger text-sm px-3"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}