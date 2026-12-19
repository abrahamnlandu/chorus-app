import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, ClipboardCheck, Music, TrendingUp, Plus, ArrowRight, Wallet, CalendarDays } from 'lucide-react';
import { presenceService } from '../services/presenceService';
import { choristeService } from '../services/choristeService';
import { chantService } from '../services/chantService';
import { evenementService } from '../services/evenementService';
import { cotisationService } from '../services/cotisationService';
import { PUPITRES, pupitreTag, pupitreBar, typeTag, initiale } from '../theme';
import { formatMontant } from '../utils/currency';

const moisCourant = new Date().toISOString().slice(0, 7);

export default function Dashboard() {
  const [stats, setStats] = useState({ totalChoristes: 0, totalPresences: 0, tauxPresence: 0, parPupitre: [] });
  const [chants, setChants] = useState([]);
  const [evenements, setEvenements] = useState([]);
  const [choristes, setChoristes] = useState([]);
  const [cotis, setCotis] = useState(null);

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
    cotisationService.stats({ mois: moisCourant }).then(({ data }) => setCotis(data)).catch(() => {});
  }, []);

  const cards = [
    { label: 'Choristes actifs', value: stats.totalChoristes, icon: Users, tile: 'tile-coral', to: '/choristes' },
    { label: 'Pointages effectués', value: stats.totalPresences, icon: ClipboardCheck, tile: 'tile-sky', to: '/presences' },
    { label: 'Chants au répertoire', value: chants.length, icon: Music, tile: 'tile-gold', to: '/chants' },
    { label: 'Taux de présence', value: `${stats.tauxPresence}%`, icon: TrendingUp, tile: 'tile-sage', to: '/statistiques' }
  ];

  const moisLabel = new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-8">
      <div className="page-header">
        <div>
          <p className="eyebrow mb-2">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="page-title">Tableau de bord</h1>
          <p className="page-subtitle">Bienvenue sur Chorus, voici l'état de votre chorale.</p>
        </div>
        <Link to="/presences/nouveau" className="btn-primary">
          <Plus size={16} /> Faire un pointage
        </Link>
      </div>

      {/* Indicateurs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <Link key={c.label} to={c.to} className="card card-hover group">
            <div className="flex items-center justify-between mb-5">
              <div className={c.tile}><c.icon size={20} /></div>
              <ArrowRight size={16} className="text-navy-500 group-hover:text-coral-400 group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="font-display text-3xl font-semibold text-cream-50">{c.value}</p>
            <p className="text-sm text-cream-400 mt-1">{c.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Répartition par pupitre */}
        <div className="card">
          <h2 className="section-title mb-5">Répartition par pupitre</h2>
          <div className="space-y-4">
            {PUPITRES.map((p) => {
              const count = stats.parPupitre.find((x) => x._id === p)?.count || 0;
              const pct = stats.totalChoristes ? (count / stats.totalChoristes) * 100 : 0;
              return (
                <div key={p}>
                  <div className="flex justify-between items-center text-sm mb-2">
                    <span className={pupitreTag[p]}>{p}</span>
                    <span className="text-cream-200 font-semibold tabular-nums">{count}</span>
                  </div>
                  <div className="progress h-2">
                    <div className={`h-full rounded-full transition-all duration-500 ${pupitreBar[p]}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Prochains événements */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <h2 className="section-title">Prochains événements</h2>
            <Link to="/evenements" className="link text-sm inline-flex items-center gap-1">Voir tout <ArrowRight size={14} /></Link>
          </div>
          {evenements.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <CalendarDays className="text-navy-500 mb-3" size={32} />
              <p className="muted text-sm">Aucun événement programmé.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {evenements.map((e) => (
                <div key={e._id} className="row-item">
                  <div className="date-tile w-14 h-14">
                    <span className="text-[10px] font-semibold uppercase tracking-wider">{new Date(e.date).toLocaleDateString('fr-FR', { month: 'short' })}</span>
                    <span className="font-display text-xl font-semibold leading-none text-cream-50">{new Date(e.date).getDate()}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-cream-50 truncate">{e.titre}</p>
                    <p className="text-sm text-cream-400">{e.heureDebut || 'Horaire à définir'}{e.lieu && ` · ${e.lieu}`}</p>
                  </div>
                  <span className={typeTag[e.type] || 'tag-muted'}>{e.type}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Cotisations du mois */}
      {cotis?.parDevise && (
        <div className="card">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="tile-gold"><Wallet size={20} /></div>
              <div>
                <h2 className="section-title">Cotisations</h2>
                <p className="text-sm text-cream-400 capitalize">{moisLabel}</p>
              </div>
            </div>
            <Link to="/cotisations" className="link text-sm inline-flex items-center gap-1">Gérer <ArrowRight size={14} /></Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {['CDF', 'USD'].map((d) => {
              const s = cotis.parDevise[d];
              return (
                <div key={d} className="surface p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className={d === 'CDF' ? 'tag-coral' : 'tag-sage'}>{d === 'CDF' ? 'Franc congolais' : 'Dollar US'}</span>
                    <span className="text-sm text-cream-300 tabular-nums">{s.taux}%</span>
                  </div>
                  <p className="font-display text-2xl font-semibold text-cream-50 tabular-nums">{formatMontant(s.recu, d)}</p>
                  <p className="text-xs text-cream-400 mt-1">reçus sur {formatMontant(s.attendu, d)} attendus</p>
                  <div className="progress h-1.5 mt-3"><div className="progress-bar" style={{ width: `${s.taux}%` }} /></div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Choristes */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <h2 className="section-title">Choristes récents</h2>
          <Link to="/choristes" className="link text-sm inline-flex items-center gap-1">Voir tout <ArrowRight size={14} /></Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {choristes.slice(0, 8).map((c) => (
            <Link key={c._id} to={`/choristes/${c._id}`} className="row-item">
              <div className="avatar w-10 h-10">{initiale(c.nom)}</div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-cream-50 truncate">{c.genre} {c.nom}</p>
                <span className={`${pupitreTag[c.pupitre]} mt-1`}>{c.pupitre}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
