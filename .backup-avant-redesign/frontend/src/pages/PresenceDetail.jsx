import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { presenceService } from '../services/presenceService';

const pupitreColors = {
  Soprano: 'bg-pink-100 text-pink-800',
  Alto: 'bg-purple-100 text-purple-800',
  Tenor: 'bg-blue-100 text-blue-800',
  Basse: 'bg-emerald-100 text-emerald-800'
};

export default function PresenceDetail() {
  const { id } = useParams();
  const [p, setP] = useState(null);

  useEffect(() => {
    presenceService.getOne(id).then(({ data }) => setP(data));
  }, [id]);

  if (!p) return <p>Chargement...</p>;

  const Section = ({ title, list, color }) => (
    <div className="card">
      <h3 className={`font-semibold mb-3 ${color}`}>{title} ({list.length})</h3>
      {list.length === 0 ? (
        <p className="text-sm text-gray-500">Aucun</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {list.map((c) => (
            <div key={c._id} className="flex items-center gap-3 p-2 rounded-lg bg-gray-50">
              <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-sm font-bold">
                {c.nom.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{c.genre} {c.nom}</p>
                <span className={`badge ${pupitreColors[c.pupitre]} mt-0.5`}>{c.pupitre}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <Link to="/presences" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900">
        <ArrowLeft size={18} /> Retour
      </Link>

      <div className="card">
        <h1 className="text-2xl font-bold text-gray-900">
          {p.titre || p.type} — {new Date(p.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </h1>
        <div className="flex gap-2 mt-2">
          <span className="badge bg-primary-100 text-primary-700">{p.type}</span>
        </div>
        {p.observations && (
          <p className="mt-4 text-gray-600 italic">"{p.observations}"</p>
        )}
      </div>

      <Section title="✅ Présents" list={p.choristesPresents} color="text-emerald-700" />
      <Section title="❌ Absents" list={p.choristesAbsents} color="text-red-700" />
      <Section title="⚠️ Excusés" list={p.choristesExcuses} color="text-amber-700" />
    </div>
  );
}