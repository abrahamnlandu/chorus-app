import { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, Users, Trophy } from 'lucide-react';
import { presenceService } from '../services/presenceService';
import { choristeService } from '../services/choristeService';
import { PUPITRES, pupitreTag, pupitreBar, initiale, nomComplet } from '../theme';

const rangStyle = [
  'bg-gold-400 text-navy-950',          // 1er : or
  'bg-cream-300 text-navy-950',         // 2e : argent crème
  'bg-coral-500 text-navy-950'          // 3e : corail (bronze)
];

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

  // Nombre de présences par choriste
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
  const maxCount = topPresents[0]?.count || 1;

  const kpis = [
    { label: 'Total choristes', value: stats.totalChoristes, icon: Users, tile: 'tile-coral' },
    { label: 'Pointages', value: stats.totalPresences, icon: BarChart3, tile: 'tile-sky' },
    { label: 'Taux de présence', value: `${stats.tauxPresence}%`, icon: TrendingUp, tile: 'tile-sage' }
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow mb-2">Analyse</p>
        <h1 className="page-title">Statistiques</h1>
        <p className="page-subtitle">Participation et engagement de la chorale</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="card">
            <div className={`${k.tile} mb-5`}><k.icon size={20} /></div>
            <p className="font-display text-4xl font-semibold text-cream-50">{k.value}</p>
            <p className="text-sm text-cream-400 mt-1">{k.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Répartition par pupitre */}
        <div className="card lg:col-span-2">
          <h2 className="section-title mb-6">Répartition par pupitre</h2>
          <div className="space-y-5">
            {PUPITRES.map((p) => {
              const count = stats.parPupitre.find((x) => x._id === p)?.count || 0;
              const pct = stats.totalChoristes ? (count / stats.totalChoristes) * 100 : 0;
              return (
                <div key={p}>
                  <div className="flex justify-between items-center text-sm mb-2">
                    <span className={pupitreTag[p]}>{p}</span>
                    <span className="text-cream-300 tabular-nums">{count} <span className="text-navy-400">· {pct.toFixed(0)}%</span></span>
                  </div>
                  <div className="progress h-2.5">
                    <div className={`h-full rounded-full transition-all duration-500 ${pupitreBar[p]}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Classement */}
        <div className="card lg:col-span-3">
          <div className="flex items-center gap-3 mb-6">
            <div className="tile-gold w-9 h-9"><Trophy size={16} /></div>
            <h2 className="section-title">Les 10 choristes les plus fidèles</h2>
          </div>
          {topPresents.length === 0 ? (
            <p className="text-cream-400 text-sm">Pas encore de données de présence.</p>
          ) : (
            <div className="space-y-2">
              {topPresents.map((c, idx) => (
                <div key={c._id} className="surface flex items-center gap-4 p-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-display font-semibold text-sm shrink-0 ${
                    rangStyle[idx] || 'bg-navy-700 text-cream-300'
                  }`}>
                    {idx + 1}
                  </div>
                  <div className="avatar w-9 h-9 text-sm">{initiale(c.nom)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-cream-50 truncate">{nomComplet(c)}</p>
                    <div className="progress h-1 mt-1.5">
                      <div className="progress-bar" style={{ width: `${(c.count / maxCount) * 100}%` }} />
                    </div>
                  </div>
                  <span className={`${pupitreTag[c.pupitre]} hidden sm:inline-flex`}>{c.pupitre}</span>
                  <span className="text-sm font-semibold text-cream-100 tabular-nums w-16 text-right">{c.count} <span className="text-xs text-cream-400 font-normal">prés.</span></span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
