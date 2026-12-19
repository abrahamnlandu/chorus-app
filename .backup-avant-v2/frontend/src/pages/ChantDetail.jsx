import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2, Music, Music2, Clock } from 'lucide-react';
import { chantService } from '../services/chantService';
import Loader from '../components/Loader';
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

  if (!c) return <Loader />;

  return (
    <div className="space-y-8">
      <Link to="/chants" className="back-link">
        <ArrowLeft size={16} /> Retour au répertoire
      </Link>

      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="tile-coral w-14 h-14">
              <Music size={28} />
            </div>
            <div>
              <h1 className="page-title">{c.titre}</h1>
              {c.compositeur && <p className="page-subtitle">Par {c.compositeur}</p>}
              <div className="flex flex-wrap gap-2 mt-3">
                <span className="tag-coral">{c.categorie}</span>
                {c.tonalite && <span className="tag-muted"><Music2 size={12} /> {c.tonalite}</span>}
                <span className="tag-muted">{c.difficultes}</span>
                {c.duree && <span className="tag-muted"><Clock size={12} /> {c.duree} min</span>}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Link to={`/chants/${id}/modifier`} className="btn-secondary"><Edit size={16} /> Modifier</Link>
            <button onClick={handleDelete} className="btn-danger"><Trash2 size={16} /> Supprimer</button>
          </div>
        </div>

        <div className="mt-6 pt-6 divider">
          <div className="flex justify-between text-sm text-cream-300 mb-2">
            <span>Niveau de maîtrise</span>
            <span className="font-semibold">{c.maitrise}%</span>
          </div>
          <div className="progress h-2">
            <div className="progress-bar" style={{ width: `${c.maitrise}%` }} />
          </div>
        </div>
      </div>

      {c.paroles && (
        <div className="card">
          <h2 className="section-title mb-4">Paroles</h2>
          <pre className="whitespace-pre-wrap font-sans text-cream-200 leading-relaxed">{c.paroles}</pre>
        </div>
      )}
    </div>
  );
}