import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ClipboardCheck, Trash2, ShieldCheck, Pencil, Printer } from 'lucide-react';
import FeuilleVierge from '../components/FeuilleVierge';
import { presenceService } from '../services/presenceService';
import toast from 'react-hot-toast';
import { typeTag, sectionTag } from '../theme';
import { dirigeantDe } from '../utils/impression';
import { useAuth } from '../context/AuthContext';
import { peut } from '../utils/roles';

export default function Presences() {
  const { user } = useAuth();
  const pointage = peut(user, 'presences.pointer');
  const suppression = peut(user, 'presences.supprimer');
  const [presences, setPresences] = useState([]);
  const [feuille, setFeuille] = useState(false);

  const load = () => presenceService.getAll().then(({ data }) => setPresences(data));
  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    if (!confirm('Supprimer ce pointage ?')) return;
    await presenceService.remove(id);
    toast.success('Pointage supprimé');
    load();
  };

  return (
    <div className="space-y-8">
      <div className="page-header">
        <div>
          <p className="eyebrow mb-2">Vie de la chorale</p>
          <h1 className="page-title">Présences</h1>
          <p className="page-subtitle">Listes de présence du mardi, du samedi, du dimanche et des cultes. Elles déterminent la fréquence de chaque choriste.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link to="/presences/service" className="btn-secondary"><ShieldCheck size={16} /> Aptitude au service</Link>
          <button onClick={() => setFeuille(true)} className="btn-secondary"><Printer size={16} /> Feuille à imprimer</button>
          {pointage && <Link to="/presences/nouveau" className="btn-primary"><Plus size={16} /> Nouvelle liste</Link>}
        </div>
      </div>

      {presences.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><ClipboardCheck size={28} /></div>
          <h3 className="section-title mb-1">Aucun pointage</h3>
          <p className="muted mb-6">Commencez par créer une feuille de présence</p>
          {pointage && <Link to="/presences/nouveau" className="btn-primary mx-auto"><Plus size={16} /> Créer un pointage</Link>}
        </div>
      ) : (
        <div className="card p-0 overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Séance</th>
                <th>Dirigée par</th>
                <th>Présents</th>
                <th>Absents</th>
                <th>Excusés</th>
                <th>Assiduité</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {presences.map((p) => {
                // Les absences excusées ne pénalisent pas l'assiduité
                const total = p.choristesPresents.length + p.choristesAbsents.length;
                const taux = total ? Math.round((p.choristesPresents.length / total) * 100) : 0;
                const retards = p.choristesRetard?.length || 0;
                return (
                  <tr key={p._id}>
                    <td>
                      <Link to={`/presences/${p._id}`} className="font-semibold text-cream-50 hover:text-coral-300 transition-colors">
                        {new Date(p.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}
                      </Link>
                      {p.titre && <p className="text-xs text-cream-400 mt-0.5">{p.titre}</p>}
                    </td>
                    <td>
                      <span className={typeTag[p.type] || 'tag-muted'}>{p.type}</span>
                      {p.section !== 'Toute la chorale' && <span className={`${sectionTag[p.section] || 'tag-muted'} ml-1`}>{p.section === 'Instrumentale' ? 'Instru.' : 'Voix'}</span>}
                    </td>
                    <td className="text-sm whitespace-nowrap">
                      {dirigeantDe(p) || <span className="text-cream-400">—</span>}
                    </td>
                    <td className="font-semibold text-sage-300 tabular-nums whitespace-nowrap">
                      {p.choristesPresents.length}
                      {retards > 0 && <span className="ml-1.5 text-xs font-normal text-coral-300" title="Arrivés en retard">dont {retards} en retard</span>}
                    </td>
                    <td className="font-semibold text-rose-300 tabular-nums">{p.choristesAbsents.length}</td>
                    <td className="font-semibold text-gold-300 tabular-nums">{p.choristesExcuses.length}</td>
                    <td>
                      <div className="flex items-center gap-2 min-w-[120px]">
                        <div className="progress h-1.5 flex-1"><div className="progress-bar" style={{ width: `${taux}%` }} /></div>
                        <span className="text-xs text-cream-300 tabular-nums w-9 text-right">{taux}%</span>
                      </div>
                    </td>
                    <td className="text-right whitespace-nowrap">
                      {pointage && (
                        <Link to={`/presences/${p._id}/modifier`} className="icon-btn inline-flex" title="Modifier">
                          <Pencil size={16} />
                        </Link>
                      )}
                      {suppression && (
                        <button onClick={() => handleDelete(p._id)} className="icon-btn-danger" title="Supprimer">
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {feuille && <FeuilleVierge onClose={() => setFeuille(false)} />}
    </div>
  );
}
