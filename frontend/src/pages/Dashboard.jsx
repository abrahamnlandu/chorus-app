import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, ClipboardCheck, Music, TrendingUp, Plus, ArrowRight, Wallet, CalendarRange,
  GraduationCap, Headphones, FileMusic, CheckCircle2, Clock, Library, UserCog
} from 'lucide-react';
import { presenceService } from '../services/presenceService';
import { choristeService } from '../services/choristeService';
import { chantService } from '../services/chantService';
import { cotisationService } from '../services/cotisationService';
import { useAuth } from '../context/AuthContext';
import { useActivite } from '../context/ActiviteContext';
import { aTraiter } from '../components/Layout';
import { peut, isPartitions, chargePresences, roleLabel } from '../utils/roles';
import { PUPITRES, pupitreTag, pupitreBar, typeTag, statutTag, initiale, formatDate, isoJour, sectionsDe } from '../theme';
import { formatMontant } from '../utils/currency';

const moisCourant = new Date().toISOString().slice(0, 7);

const salutation = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
};

export default function Dashboard() {
  const { user } = useAuth();
  const { activite } = useActivite();
  const direction = peut(user, 'statistiques.voir');
  const tresorerie = peut(user, 'cotisations.voir');
  const pointage = peut(user, 'presences.pointer');
  const [stats, setStats] = useState({ totalChoristes: 0, totalPresences: 0, tauxPresence: 0, parPupitre: [] });
  const [nbChants, setNbChants] = useState(0);
  const [choristes, setChoristes] = useState([]);
  const [cotis, setCotis] = useState(null);

  useEffect(() => {
    chantService.getAll().then(({ data }) => setNbChants(data.length)).catch(() => {});
    if (direction) {
      presenceService.stats().then(({ data }) => setStats(data)).catch(() => {});
      choristeService.getAll({ actif: true }).then(({ data }) => setChoristes(data)).catch(() => {});
    }
    if (tresorerie) cotisationService.stats({ mois: moisCourant }).then(({ data }) => setCotis(data)).catch(() => {});
  }, [direction, tresorerie]);

  const taches = aTraiter(activite, user);
  const seances = activite?.prochainesSeances || [];
  const prenom = (user?.nom || '').split(' ')[0];
  const moi = user?._id || user?.id;

  const cards = [
    { label: 'Choristes actifs', value: stats.totalChoristes, icon: Users, tile: 'tile-coral', to: '/choristes' },
    { label: 'Listes de présence', value: stats.totalPresences, icon: ClipboardCheck, tile: 'tile-sky', to: '/presences' },
    { label: 'Cantiques au répertoire', value: nbChants, icon: Music, tile: 'tile-gold', to: '/chants' },
    { label: 'Taux de présence', value: `${stats.tauxPresence}%`, icon: TrendingUp, tile: 'tile-sage', to: '/statistiques' }
  ];

  const listePresence = { to: '/presences/nouveau', label: 'Faire la liste de présence', icon: ClipboardCheck };
  const raccourcis = peut(user, 'planning.organiser') ? [
    { to: '/planning', label: 'Organiser la semaine', icon: CalendarRange },
    { to: '/equipe', label: 'Équipe des dirigeants', icon: UserCog },
    { to: '/devoirs?nouveau=1', label: 'Donner un devoir', icon: GraduationCap },
    { to: '/partitions?nouveau=1', label: 'Demander des partitions', icon: FileMusic }
  ] : direction ? [
    { to: '/planning', label: 'Mes séances', icon: CalendarRange },
    { to: '/devoirs?nouveau=1', label: 'Donner un devoir', icon: GraduationCap },
    { to: '/partitions?nouveau=1', label: 'Demander des partitions', icon: FileMusic },
    listePresence
  ] : isPartitions(user) ? [
    { to: '/partitions', label: 'Partitions demandées', icon: FileMusic },
    { to: '/partitheque', label: 'Classement des partitions', icon: Library },
    { to: '/devoirs', label: 'Mes devoirs', icon: GraduationCap },
    chargePresences(user) ? listePresence : { to: '/planning', label: 'Planning de la semaine', icon: CalendarRange }
  ] : [
    { to: '/devoirs', label: 'Mes devoirs', icon: GraduationCap },
    { to: '/chants', label: 'Répertoire et partitions', icon: Music },
    chargePresences(user) ? listePresence : { to: '/audio', label: 'Écouter les audios', icon: Headphones },
    { to: '/planning', label: 'Planning de la semaine', icon: CalendarRange }
  ];

  return (
    <div className="space-y-8">
      {/* En-tête */}
      <div className="page-header">
        <div>
          <p className="eyebrow mb-2 capitalize">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          <h1 className="page-title">{salutation()}, {prenom}</h1>
          <p className="page-subtitle">{roleLabel(user)} · voici ce qui se passe dans la chorale.</p>
        </div>
        {pointage && <Link to="/presences/nouveau" className="btn-primary"><Plus size={16} /> Nouvelle liste de présence</Link>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* À traiter */}
        <div className="card lg:col-span-2">
          <h2 className="section-title mb-4">À traiter</h2>
          {taches.length === 0 ? (
            <div className="flex items-center gap-3 surface p-4">
              <CheckCircle2 size={20} className="text-sage-300" />
              <p className="text-sm text-cream-200">Tout est à jour. Rien ne vous attend pour le moment.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {taches.map((t) => (
                <Link key={t.texte} to={t.to} className="group surface p-4 flex items-center gap-3 hover:border-navy-500 transition-colors">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${t.ton === 'rose' ? 'bg-rose-400' : 'bg-coral-500'}`} />
                  <span className="flex-1 text-sm text-cream-100">{t.texte}</span>
                  <ArrowRight size={16} className="text-navy-500 group-hover:text-coral-400 transition-colors" />
                </Link>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mt-6 pt-6 divider">
            {raccourcis.map((r) => (
              <Link key={r.to} to={r.to} className="group flex flex-col gap-3 p-3 rounded-lg hover:bg-navy-800 transition-colors">
                <div className="tile-cream w-9 h-9 group-hover:bg-coral-500/15 group-hover:text-coral-300 group-hover:ring-coral-500/25 transition-colors"><r.icon size={16} /></div>
                <span className="text-sm font-medium text-cream-200 group-hover:text-cream-50 leading-snug">{r.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Prochaines séances */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Prochaines séances</h2>
            <Link to="/planning" className="link text-sm inline-flex items-center gap-1">Planning <ArrowRight size={14} /></Link>
          </div>
          {seances.length === 0 ? (
            <p className="text-sm text-cream-400">Le planning des prochains jours n'est pas encore publié.</p>
          ) : (
            <ul className="space-y-1">
              {seances.map((s) => {
                const aujourdhui = String(s.date).slice(0, 10) === isoJour();
                return (
                  <li key={s._id} className="row-item px-2">
                    <div className="date-tile w-12 h-12">
                      <span className="text-[9px] font-semibold uppercase tracking-wider">{formatDate(s.date, { weekday: 'short' })}</span>
                      <span className="font-display text-lg font-semibold leading-none text-cream-50">{formatDate(s.date, { day: 'numeric' })}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-cream-50 truncate">{s.titre || s.type}{aujourdhui && <span className="text-coral-300 font-normal"> · aujourd'hui</span>}</p>
                      <p className="text-xs text-cream-400 truncate flex items-center gap-1">
                        <Clock size={11} /> {s.heure || 'Horaire à préciser'} · {s.dirigeant ? (s.dirigeant._id === moi ? 'vous dirigez' : s.dirigeant.nom) : <span className="text-gold-300">sans dirigeant</span>}
                      </p>
                      {s.pointeur?._id === moi && <p className="text-xs text-coral-300">Vous faites la liste de présence</p>}
                    </div>
                    {s.statut === 'Remplaçant à désigner' ? <span className={statutTag[s.statut]}>Remplaçant</span> : <span className={typeTag[s.type]}>{s.type}</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {direction && (
        <>
          {/* Indicateurs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map((c) => (
              <Link key={c.label} to={c.to} className="card card-hover group">
                <div className="flex items-center justify-between mb-5">
                  <div className={c.tile}><c.icon size={20} /></div>
                  <ArrowRight size={16} className="text-navy-500 group-hover:text-coral-400 transition-colors" />
                </div>
                <p className="stat-value">{c.value}</p>
                <p className="text-sm text-cream-400 mt-1">{c.label}</p>
              </Link>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
                      <div className="progress h-2"><div className={`h-full rounded-full transition-all duration-500 ${pupitreBar[p]}`} style={{ width: `${pct}%` }} /></div>
                    </div>
                  );
                })}
                <div className="flex justify-between items-center text-sm pt-2">
                  <span className="tag-sky">Instrumentale</span>
                  <span className="text-cream-200 font-semibold tabular-nums">{choristes.filter((c) => sectionsDe(c).includes('Instrumentale')).length}</span>
                </div>
              </div>
            </div>

            {cotis?.parDevise && (
              <div className="card lg:col-span-2">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="tile-gold"><Wallet size={20} /></div>
                    <div>
                      <h2 className="section-title">Cotisations</h2>
                      <p className="text-sm text-cream-400 capitalize">{new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</p>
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
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-5">
              <h2 className="section-title">Choristes</h2>
              <Link to="/choristes" className="link text-sm inline-flex items-center gap-1">Voir tout <ArrowRight size={14} /></Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {choristes.slice(0, 8).map((c) => (
                <Link key={c._id} to={`/choristes/${c._id}`} className="row-item">
                  <div className="avatar w-10 h-10">{initiale(c.nom)}</div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-cream-50 truncate">{c.genre} {c.nom}</p>
                    {c.pupitre ? <span className={`${pupitreTag[c.pupitre]} mt-1`}>{c.pupitre}</span> : <span className="tag-sky mt-1">{c.instrument || 'Instrumentale'}</span>}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
