import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, ClipboardCheck, Music, Calendar, TrendingUp, Plus } from 'lucide-react';
import { presenceService } from '../services/presenceService';
import { choristeService } from '../services/choristeService';
import { chantService } from '../services/chantService';
import { evenementService } from '../services/evenementService';

export default function Dashboard() {
  const [stats, setStats] = useState({ totalChoristes: 0, totalPresences: 0, tauxPresence: 0, parPupitre: [] });
  const [chants, setChants] = useState([]);
  const [evenements, setEvenements] = useState([]);
  const [choristes, setChoristes] = useState([]);

  useEffect(() => {
    Promise.all([
      presenceService.stats(),
      chantService.getAll(),
      evenementService.getAll(),
      choristeService.getAll()
    ]).then(([s, c, e, ch]) => {
      setStats(s.data);
      setChants(c.data);
      setEvenements(e.data.slice(0, 3));
      setChoristes(ch.data);
    });
  }, []);

  const pupitreColors = {
    Soprano: 'bg-pink-100 text-pink-800',
    Alto: 'bg-purple-100 text-purple-800',
    Tenor: 'bg-blue-100 text-blue-800',
    Basse: 'bg-emerald-100 text-emerald-800'
  };

  const cards = [
    { label: 'Choristes actifs', value: stats.totalChoristes, icon: Users, color: 'bg-blue-500', to: '/choristes' },
    { label: 'Pointages effectués', value: stats.totalPresences, icon: ClipboardCheck, color: 'bg-purple-500', to: '/presences' },
    { label: 'Chants au répertoire', value: chants.length, icon: Music, color: 'bg-pink-500', to: '/chants' },
    { label: 'Taux de présence', value: `${stats.tauxPresence}%`, icon: TrendingUp, color: 'bg-emerald-500', to: '/statistiques' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
          <p className="text-gray-500">Bienvenue sur Chorus App 🎵</p>
        </div>
        <div className="flex gap-2">
          <Link to="/presences/nouveau" className="btn-primary">
            <Plus size={16} /> Faire un pointage
          </Link>
        </div>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <Link key={c.label} to={c.to} className="card hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-lg ${c.color} flex items-center justify-center text-white`}>
                <c.icon size={20} />
              </div>
            </div>
            <p className="text-sm text-gray-500">{c.label}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{c.value}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Répartition par pupitre */}
        <div className="card lg:col-span-1">
          <h2 className="font-semibold text-gray-900 mb-4">Répartition par pupitre</h2>
          <div className="space-y-3">
            {['Soprano', 'Alto', 'Tenor', 'Basse'].map((p) => {
              const count = stats.parPupitre.find((x) => x._id === p)?.count || 0;
              const pct = stats.totalChoristes ? (count / stats.totalChoristes) * 100 : 0;
              return (
                <div key={p}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className={`badge ${pupitreColors[p]}`}>{p}</span>
                    <span className="text-gray-600 font-medium">{count}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div className="bg-primary-500 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Prochains événements */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Prochains événements</h2>
            <Link to="/evenements" className="text-sm text-primary-600 hover:underline">Voir tout →</Link>
          </div>
          {evenements.length === 0 ? (
            <p className="text-gray-500 text-sm">Aucun événement programmé.</p>
          ) : (
            <div className="space-y-3">
              {evenements.map((e) => (
                <div key={e._id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50">
                  <div className="w-12 h-12 rounded-lg bg-primary-100 text-primary-700 flex flex-col items-center justify-center">
                    <span className="text-xs font-medium">{new Date(e.date).toLocaleDateString('fr-FR', { month: 'short' })}</span>
                    <span className="text-lg font-bold leading-none">{new Date(e.date).getDate()}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{e.titre}</p>
                    <p className="text-sm text-gray-500">{e.type} • {e.heureDebut || 'Horaire à définir'}</p>
                  </div>
                  <span className="badge bg-primary-100 text-primary-700">{e.type}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Choristes aperçu */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">Choristes récents</h2>
          <Link to="/choristes" className="text-sm text-primary-600 hover:underline">Voir tout →</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {choristes.slice(0, 8).map((c) => (
            <Link key={c._id} to={`/choristes/${c._id}`} className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50">
              <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold">
                {c.nom.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{c.genre} {c.nom}</p>
                <span className={`badge ${pupitreColors[c.pupitre]} mt-0.5`}>{c.pupitre}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}