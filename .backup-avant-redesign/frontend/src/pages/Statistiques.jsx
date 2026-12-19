import { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, Users } from 'lucide-react';
import { presenceService } from '../services/presenceService';
import { choristeService } from '../services/choristeService';

export default function Statistiques() {
  const [stats, setStats] = useState({ totalChoristes: 0, totalPresences: 0, tauxPresence: 0, parPupitre: [] });
  const [presences, setPresences] = useState([]);
  const [choristes, setChoristes] = useState([]);

  useEffect(() => {
    Promise.all([presenceService.stats(), presenceService.getAll(), choristeService.getAll()])
      .then(([s, p, c]) => {
        setStats(s.data);
        setPresences(p.data);
        setChoristes(c.data);
      });
  }, []);

  const pupitreColors = {
    Soprano: 'bg-pink-500',
    Alto: 'bg-purple-500',
    Tenor: 'bg-blue-500',
    Basse: 'bg-emerald-500'
  };

  // Taux de présence par choriste
  const presenceByChoriste = {};
  presences.forEach((p) => {
    p.choristesPresents?.forEach((c) => {
      presenceByChoriste[c._id] = (presenceByChoriste[c._id] || 0) + 1;
    });
  });

  const topPresents = choristes
    .map((c) => ({ ...c, count: presenceByChoriste[c._id] || 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Statistiques</h1>
        <p className="text-gray-500">Analyse de la participation et de l'engagement</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-blue-500 text-white flex items-center justify-center">
              <Users size={20} />
            </div>
            <p className="text-sm text-gray-500">Total choristes</p>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats.totalChoristes}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-purple-500 text-white flex items-center justify-center">
              <BarChart3 size={20} />
            </div>
            <p className="text-sm text-gray-500">Pointages</p>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats.totalPresences}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-emerald-500 text-white flex items-center justify-center">
              <TrendingUp size={20} />
            </div>
            <p className="text-sm text-gray-500">Taux de présence</p>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats.tauxPresence}%</p>
        </div>
      </div>

      {/* Répartition par pupitre */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Répartition par pupitre</h2>
        <div className="space-y-4">
          {['Soprano', 'Alto', 'Tenor', 'Basse'].map((p) => {
            const count = stats.parPupitre.find((x) => x._id === p)?.count || 0;
            const pct = stats.totalChoristes ? (count / stats.totalChoristes) * 100 : 0;
            return (
              <div key={p}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-gray-700">{p}</span>
                  <span className="text-gray-600">{count} ({pct.toFixed(0)}%)</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-3">
                  <div className={`${pupitreColors[p]} h-3 rounded-full transition-all`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top choristes */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">🏆 Top 10 des choristes les plus fidèles</h2>
        {topPresents.length === 0 ? (
          <p className="text-gray-500 text-sm">Pas encore de données de présence.</p>
        ) : (
          <div className="space-y-2">
            {topPresents.map((c, idx) => (
              <div key={c._id} className="flex items-center gap-4 p-3 rounded-lg bg-gray-50">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                  idx === 0 ? 'bg-amber-400 text-white' :
                  idx === 1 ? 'bg-gray-300 text-gray-800' :
                  idx === 2 ? 'bg-orange-400 text-white' :
                  'bg-primary-100 text-primary-700'
                }`}>
                  {idx + 1}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{c.genre} {c.nom}</p>
                  <p className="text-xs text-gray-500">{c.pupitre}</p>
                </div>
                <span className="badge bg-primary-100 text-primary-700">{c.count} présences</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}