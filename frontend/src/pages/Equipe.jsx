import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarRange, UserCheck, Hourglass, UserX, Hand, Search, ClipboardCheck, Phone, ArrowRight, Printer } from 'lucide-react';
import ExportListe from '../components/ExportListe';
import toast from 'react-hot-toast';
import { planningService } from '../services/planningService';
import { userService } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/ui';
import Loader from '../components/Loader';
import { initiale, formatDate, isoJour, nomComplet } from '../theme';
import { ROLE_LABELS, DELEGATION_LABELS, DELEGATIONS_MEMBRE, peut } from '../utils/roles';

const PERIODES = [[14, '2 semaines'], [28, '4 semaines'], [56, '8 semaines']];

// Nom affiché d'un dirigeant : celui de sa fiche choriste si elle est liée (« Frère … »)
const nomDirigeant = (l) => (l.dirigeant.choristeId ? nomComplet(l.dirigeant.choristeId) : l.dirigeant.nom);
const triDirigeant = (l) => (l.dirigeant.choristeId ? `${l.dirigeant.choristeId.prenom || ''} ${l.dirigeant.choristeId.nom}` : l.dirigeant.nom);

/** Espace du dirigeant responsable : suivi des dirigeants et délégations */
export default function Equipe() {
  const { user } = useAuth();
  const moi = user?._id || user?.id;
  const [jours, setJours] = useState(28);
  const [charge, setCharge] = useState(null);
  const [membres, setMembres] = useState(null);
  const [q, setQ] = useState('');
  const [exporter, setExporter] = useState(false);

  useEffect(() => {
    const fin = new Date(); fin.setDate(fin.getDate() + jours);
    setCharge(null);
    planningService.charge({ debut: isoJour(), fin: isoJour(fin) }).then(({ data }) => setCharge(data)).catch(() => setCharge({ lignes: [] }));
  }, [jours]);
  useEffect(() => { userService.membres().then(({ data }) => setMembres(data)).catch(() => setMembres([])); }, []);

  /** Confie ou retire une tâche : pointage voix, pointage instrumental, planning instrumental */
  const deleguer = async (u, tache, actif) => {
    const delegations = actif ? [...new Set([...(u.delegations || []), tache])] : (u.delegations || []).filter((d) => d !== tache);
    try {
      await userService.delegations(u._id, delegations);
      const maj = (x) => (x._id === u._id ? { ...x, delegations } : x);
      setMembres((l) => l && l.map(maj));
      setCharge((c) => c && { ...c, lignes: c.lignes.map((l) => ({ ...l, dirigeant: maj(l.dirigeant) })) });
      toast.success(`${u.nom} : « ${DELEGATION_LABELS[tache]} » ${actif ? 'confié' : 'retiré'}`);
    } catch (err) { toast.error(err.response?.data?.message || 'Action impossible'); }
  };
  const organise = peut(user, 'planning.organiser');

  const delegues = (membres || []).filter((u) => (u.delegations || []).some((d) => DELEGATIONS_MEMBRE.includes(d)));
  const candidats = useMemo(() => (membres || [])
    .filter((u) => DELEGATIONS_MEMBRE.some((d) => !(u.delegations || []).includes(d)))
    .filter((u) => !q || `${u.nom} ${u.choristeId ? nomComplet(u.choristeId) : ''}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(b.role === 'partitions') - Number(a.role === 'partitions') || a.nom.localeCompare(b.nom)), [membres, q]);

  const kpis = charge ? [
    ['À affecter', charge.aAffecter, CalendarRange, 'tile-gold'],
    ['Remplaçants à désigner', charge.aRemplacer, UserX, 'tile-rose'],
    ['Sans réponse', charge.enAttente, Hourglass, 'tile-sky']
  ] : [];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Coordination"
        title="Équipe des dirigeants"
        subtitle="Vous organisez la semaine : suivez les séances confiées à chaque dirigeant, leurs réponses, et choisissez qui fait la liste de présence."
      >
        <button onClick={() => setExporter(true)} disabled={!charge?.lignes?.length} className="btn-secondary"><Printer size={16} /> Imprimer / exporter</button>
        <Link to="/planning" className="btn-primary"><CalendarRange size={16} /> Organiser le planning</Link>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-cream-400">Période :</span>
        <div className="segmented">
          {PERIODES.map(([n, l]) => (
            <button key={n} onClick={() => setJours(n)} className={`segment ${jours === n ? 'segment-active' : ''}`}>{l}</button>
          ))}
        </div>
      </div>

      {charge === null ? <Loader /> : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {kpis.map(([l, n, Icon, tile]) => (
              <Link key={l} to="/planning" className="card card-hover flex items-center gap-4">
                <div className={tile}><Icon size={20} /></div>
                <div>
                  <p className="stat-value">{n || 0}</p>
                  <p className="text-sm text-cream-400">{l}</p>
                </div>
              </Link>
            ))}
          </div>

          <div className="card p-0 overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Dirigeant</th>
                  <th className="text-center">Séances</th>
                  <th className="text-center">Confirmées</th>
                  <th className="text-center">Sans réponse</th>
                  <th className="text-center">Indisponible</th>
                  <th className="text-center">Se propose</th>
                  <th className="text-center" title="Séances réellement dirigées, d'après les listes de présence des 30 derniers jours">Conduites (30 j)</th>
                  <th>Prochaine séance</th>
                  {organise && <th title="Le dirigeant organise le planning de la chorale instrumentale">Planning instrumental</th>}
                </tr>
              </thead>
              <tbody>
                {charge.lignes.length === 0 && (
                  <tr><td colSpan="9" className="text-center text-cream-400 py-8">Aucun compte dirigeant. L'administrateur les crée depuis la page Utilisateurs.</td></tr>
                )}
                {charge.lignes.map((l) => (
                  <tr key={l.dirigeant._id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="avatar w-8 h-8 text-xs">{initiale(l.dirigeant.nom)}</div>
                        <div className="min-w-0">
                          <p className="font-semibold text-cream-50 truncate">{l.dirigeant.nom}{l.dirigeant._id === moi && <span className="text-cream-400 font-normal"> (vous)</span>}</p>
                          <p className="text-xs text-cream-400 flex items-center gap-2">
                            {ROLE_LABELS[l.dirigeant.role]}
                            {l.dirigeant.telephone && <a href={`tel:${l.dirigeant.telephone}`} className="hover:text-coral-300 inline-flex items-center gap-1"><Phone size={10} /> {l.dirigeant.telephone}</a>}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="text-center font-semibold text-cream-50 tabular-nums">{l.total}</td>
                    <td className="text-center"><span className={l.confirmees ? 'tag-sage' : 'tag-muted'}>{l.confirmees}</span></td>
                    <td className="text-center"><span className={l.enAttente ? 'tag-sky' : 'tag-muted'}>{l.enAttente}</span></td>
                    <td className="text-center"><span className={l.indisponibilites ? 'tag-rose' : 'tag-muted'}>{l.indisponibilites}</span></td>
                    <td className="text-center">{l.volontariats ? <span className="tag-coral"><Hand size={11} /> {l.volontariats}</span> : <span className="tag-muted">0</span>}</td>
                    <td className="text-center font-semibold tabular-nums text-cream-100">{l.conduites ?? 0}</td>
                    <td className="text-cream-300 text-sm whitespace-nowrap">
                      {l.prochaine ? <span className="capitalize">{formatDate(l.prochaine.date, { weekday: 'short', day: 'numeric', month: 'short' })} · {l.prochaine.titre || l.prochaine.type}</span> : <span className="text-navy-400">—</span>}
                    </td>
                    {organise && (
                      <td>
                        {l.dirigeant.role === 'dirigeant' || l.dirigeant.role === 'chef' ? (
                          <label className="inline-flex items-center gap-2 text-sm text-cream-300 cursor-pointer">
                            <input type="checkbox" checked={(l.dirigeant.delegations || []).includes('planning-instru')}
                              onChange={(e) => deleguer(l.dirigeant, 'planning-instru', e.target.checked)} />
                            Responsable
                          </label>
                        ) : <span className="text-navy-400 text-xs">{l.dirigeant.role === 'responsable' ? 'd\'office' : '—'}</span>}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Délégation de la liste de présence */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="card">
          <div className="flex items-center gap-3 mb-1">
            <div className="tile-coral w-9 h-9"><ClipboardCheck size={16} /></div>
            <h2 className="section-title">Liste de présence confiée à</h2>
          </div>
          <p className="text-sm text-cream-400 mb-5">Les dirigeants font la liste de présence. Vous pouvez aussi la confier au gestionnaire des partitions ou à un membre de confiance : pour la chorale voix, pour la chorale instrumentale, ou les deux. Le dirigeant d'une séance peut aussi désigner qui la pointe, depuis le planning.</p>
          {membres === null ? <Loader /> : delegues.length === 0 ? (
            <p className="text-sm text-cream-400 surface p-4">Personne pour le moment. Choisissez un membre dans la liste ci-contre.</p>
          ) : (
            <ul className="space-y-2">
              {delegues.map((u) => (
                <li key={u._id} className="surface p-3 flex items-center gap-3">
                  <div className="avatar w-8 h-8 text-xs">{initiale(u.nom)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-cream-50 truncate">{u.nom}</p>
                    <p className="text-xs text-cream-400">{ROLE_LABELS[u.role]}{u.choristeId?.pupitre ? ` · ${u.choristeId.pupitre}` : ''}{u.choristeId?.instrument ? ` · ${u.choristeId.instrument}` : ''}</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {DELEGATIONS_MEMBRE.filter((d) => (u.delegations || []).includes(d)).map((d) => (
                        <button key={d} onClick={() => deleguer(u, d, false)} className="tag-coral" title="Retirer cette tâche">{DELEGATION_LABELS[d]} ✕</button>
                      ))}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {delegues.length > 0 && (
            <p className="hint mt-4 flex items-center gap-1.5">
              Dans le planning, choisissez qui fait la liste de chaque séance. <Link to="/planning" className="link inline-flex items-center gap-1">Planning <ArrowRight size={12} /></Link>
            </p>
          )}
        </div>

        <div className="card">
          <h2 className="section-title mb-4">Confier à un membre</h2>
          <div className="relative mb-3">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
            <input className="input pl-10" placeholder="Rechercher un membre…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {membres === null ? <Loader /> : candidats.length === 0 ? (
            <p className="text-sm text-cream-400 p-2">Aucun compte de membre trouvé. Les comptes sont créés par l'administrateur.</p>
          ) : (
            <ul className="max-h-[420px] overflow-y-auto space-y-1 -mx-2">
              {candidats.map((u) => (
                <li key={u._id} className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-navy-800">
                  <div className="avatar w-8 h-8 text-xs">{initiale(u.nom)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-cream-100 truncate">{u.nom}</p>
                    <p className="text-xs text-cream-400">{ROLE_LABELS[u.role]}{u.choristeId?.pupitre ? ` · ${u.choristeId.pupitre}` : ''}{u.choristeId?.instrument ? ` · ${u.choristeId.instrument}` : ''}</p>
                  </div>
                  {DELEGATIONS_MEMBRE.filter((d) => !(u.delegations || []).includes(d)).map((d) => (
                    <button key={d} onClick={() => deleguer(u, d, true)} className="btn-secondary btn-sm" title={DELEGATION_LABELS[d]}>
                      <UserCheck size={14} /> {d === 'presences' ? 'Voix' : 'Instru.'}
                    </button>
                  ))}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {exporter && charge && (
        <ExportListe
          titre="Liste des dirigeants"
          elements={charge.lignes}
          nom={nomDirigeant}
          tri={triDirigeant}
          champs={[
            { cle: 'role', label: 'Rôle', valeur: (l) => (l.dirigeant.role === 'admin' ? 'Administrateur (dirige aussi)' : ROLE_LABELS[l.dirigeant.role]), defaut: true },
            { cle: 'telephone', label: 'Téléphone', valeur: (l) => l.dirigeant.telephone || l.dirigeant.choristeId?.telephone, defaut: true },
            { cle: 'email', label: 'Email', valeur: (l) => l.dirigeant.email },
            { cle: 'pupitre', label: 'Pupitre', valeur: (l) => l.dirigeant.choristeId?.pupitre },
            { cle: 'instrument', label: 'Instrument', valeur: (l) => l.dirigeant.choristeId?.instrument },
            { cle: 'seances', label: `Séances prévues (${PERIODES.find(([n]) => n === jours)?.[1]})`, valeur: (l) => String(l.total) },
            { cle: 'confirmees', label: 'Séances confirmées', valeur: (l) => String(l.confirmees) },
            { cle: 'conduites', label: 'Conduites (30 derniers jours)', valeur: (l) => String(l.conduites ?? 0) },
            { cle: 'prochaine', label: 'Prochaine séance', valeur: (l) => (l.prochaine ? `${formatDate(l.prochaine.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${l.prochaine.titre || l.prochaine.type}` : '') }
          ]}
          filtres={[
            { cle: 'tous', label: 'Tous les dirigeants', appliquer: (l) => l },
            { cle: 'responsable', label: 'Dirigeant responsable', appliquer: (l) => l.filter((x) => x.dirigeant.role === 'responsable') },
            { cle: 'autres', label: 'Dirigeants (hors responsable)', appliquer: (l) => l.filter((x) => x.dirigeant.role !== 'responsable') }
          ]}
          onClose={() => setExporter(false)}
        />
      )}
    </div>
  );
}
