import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2, Music } from 'lucide-react';
import { chantService } from '../services/chantService';
import toast from 'react-hot-toast';

export default function ChantDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [c, setC] = useState(null);

  useEffect(() => {
    chantService.getOne(id).then(({ data }) => setC(data));
  }, [id]);

  const handleDelete = async () => {
    if (!confirm('Supprimer ce chant ?')) return;
    await chantService.remove(id);
    toast.success('Chant supprimé');
    navigate('/chants');
  };

  if (!c) return <p>Chargement...</p>;

  return (
    <div className="space-y-6">
      <Link to="/chants" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900">
        <ArrowLeft size={18} /> Retour au répertoire
      </Link>

      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center">
              <Music size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{c.titre}</h1>
              {c.compositeur && <p className="text-gray-500">Par {c.compositeur}</p>}
              <div className="flex flex-wrap gap-2 mt-3">
                <span className="badge bg-primary-100 text-primary-700">{c.categorie}</span>
                {c.tonalite && <span className="badge bg-gray-100 text-gray-700">🎼 {c.tonalite}</span>}
                <span className="badge bg-gray-100 text-gray-700">{c.difficultes}</span>
                {c.duree && <span className="badge bg-gray-100 text-gray-700">⏱ {c.duree} min</span>}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Link to={`/chants/${id}/modifier`} className="btn-secondary"><Edit size={16} /> Modifier</Link>
            <button onClick={handleDelete} className="btn-danger"><Trash2 size={16} /> Supprimer</button>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Niveau de maîtrise</span>
            <span className="font-semibold">{c.maitrise}%</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div className="bg-primary-500 h-2 rounded-full transition-all" style={{ width: `${c.maitrise}%` }} />
          </div>
        </div>
      </div>

      {c.paroles && (
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Paroles</h2>
          <pre className="whitespace-pre-wrap font-sans text-gray-700 leading-relaxed">{c.paroles}</pre>
        </div>
      )}
    </div>
  );
}