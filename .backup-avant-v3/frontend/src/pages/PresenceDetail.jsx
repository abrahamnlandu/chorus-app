import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Check, X, AlertCircle } from 'lucide-react';
import { presenceService } from '../services/presenceService';
import Loader from '../components/Loader';
import { pupitreTag, typeTag, initiale } from '../theme';

function Section({ title, list, icon: Icon, tile, accent }) {
  return (
    <div className="card">
      <div className="flex items-center gap-3 mb-4">
        <div className={`${tile} w-9 h-9`}><Icon size={16} /></div>
        <h3 className="section-title">{title}</h3>
        <span className={`ml-auto font-display text-2xl font-semibold ${accent}`}>{list.length}</span>
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-cream-400">Aucun</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {list.map((c) => (
            <div key={c._id} className="surface flex items-center gap-3 p-2.5">
              <div className="avatar w-8 h-8 text-sm">{initiale(c.nom)}</div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-cream-50 truncate">{c.genre} {c.nom}</p>
              </div>
              <span className={pupitreTag[c.pupitre]}>{c.pupitre}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PresenceDetail() {
  const { id } = useParams();
  const [p, setP] = useState(null);

  useEffect(() => {
    presenceService.getOne(id).then(({ data }) => setP(data));
  }, [id]);

  if (!p) return <Loader />;

  return (
    <div className="space-y-8">
      <Link to="/presences" className="back-link"><ArrowLeft size={16} /> Retour aux présences</Link>

      <div className="card">
        <span className={typeTag[p.type] || 'tag-muted'}>{p.type}</span>
        <h1 className="page-title mt-3">{p.titre || p.type}</h1>
        <p className="page-subtitle capitalize">
          {new Date(p.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
        {p.observations && (
          <blockquote className="mt-5 pl-4 border-l-2 border-coral-500/60 text-cream-300 italic">{p.observations}</blockquote>
        )}
      </div>

      <Section title="Présents" list={p.choristesPresents} icon={Check} tile="tile-sage" accent="text-sage-300" />
      <Section title="Absents" list={p.choristesAbsents} icon={X} tile="tile-coral" accent="text-rose-300" />
      <Section title="Excusés" list={p.choristesExcuses} icon={AlertCircle} tile="tile-gold" accent="text-gold-300" />
    </div>
  );
}
