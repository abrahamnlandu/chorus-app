import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft, ChevronRight, CalendarPlus, Hand, UserX, Pencil, ClipboardCheck,
  FileMusic, Clock, AlertTriangle, Guitar, Mic2, Trash2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { planningService } from '../services/planningService';
import { userService } from '../services/userService';
import { chantService } from '../services/chantService';
import { useAuth } from '../context/AuthContext';
import { useActivite } from '../context/ActiviteContext';
import { isDirection } from '../utils/roles';
import { statutTag, typeTag, initiale, isoJour, lundiDe, formatDate } from '../theme';
import { PageHeader } from '../components/ui';
import Modal from '../components/Modal';
import Loader from '../components/Loader';

const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

function ajouterJours(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }

export default function Planning() {
  const { user } = useAuth();
  const { rafraichir } = useActivite();
  const direction = isDirection(user);
  const [lundi, setLundi] = useState(lundiDe());
  const [seances, setSeances] = useState(null);
  const [equipe, setEquipe] = useState([]);
  const [chants, setChants] = useState([]);
  const [edition, setEdition] = useState(null);
  const [desistement, setDesistement] = useState(null);
  const [motif, setMotif] = useState('');
  const [nouvelle, setNouvelle] = useState(null);

  const dimanche = ajouterJours(lundi, 6);
  const moi = user?._id || user?.id;

  const charger = useCallback(() => {
    planningService.getAll({ debut: isoJour(lundi), fin: isoJour(dimanche) })
      .then(({ data }) => setSeances(data))
      .catch(() => setSeances([]));
  }, [lundi]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setSeances(null); charger(); }, [charger]);
  useEffect(() => {
    userService.equipe().then(({ data }) => setEquipe(data)).catch(() => {});
    if (direction) chantService.getAll().then(({ data }) => setChants(data)).catch(() => {});
  }, [direction]);

  const dirigeants = equipe.filter((u) => ['dirigeant', 'chef', 'admin'].includes(u.role));

  const parJour = useMemo(() => {
    const m = {};
    (seances || []).forEach((s) => {
      const k = String(s.date).slice(0, 10);
      (m[k] = m[k] || []).push(s);
    });
    return m;
  }, [seances]);

  // Charge de chaque dirigeant sur la semaine affichée
  const charge = useMemo(() => {
    const c = {};
    (seances || []).forEach((s) => { if (s.dirigeant) c[s.dirigeant._id] = (c[s.dirigeant._id] || 0) + 1; });
    return c;
  }, [seances]);

  const action = async (promesse, succes) => {
    try { await promesse; toast.success(succes); charger(); rafraichir(); }
    catch (err) { toast.error(err.response?.data?.message || 'Action impossible'); }
  };

  const generer = (semaines) => action(
    planningService.generer({ debut: isoJour(lundi), semaines }).then(({ data }) => { if (!data.crees) throw { response: { data: { message: data.message } } }; }),
    semaines > 1 ? `Planning des ${semaines} prochaines semaines créé` : 'Semaine type ajoutée au planning'
  );

  const enregistrerEdition = async (e) => {
    e.preventDefault();
    const { _id, dirigeant, chants: cs, ...reste } = edition;
    await action(planningService.update(_id, { ...reste, dirigeant: dirigeant || null, chants: cs }), 'Séance mise à jour');
    setEdition(null);
  };

  const creer = async (e) => {
    e.preventDefault();
    await action(planningService.create(nouvelle), 'Séance ajoutée');
    setNouvelle(null);
  };

  const confirmerDesistement = async (e) => {
    e.preventDefault();
    await action(planningService.indisponible(desistement._id, motif), 'Les autres dirigeants ont été prévenus');
    setDesistement(null); setMotif('');
  };

  const cetteSemaine = isoJour(lundi) === isoJour(lundiDe());
  const titreSemaine = `Du ${lundi.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} au ${dimanche.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`;
  const aRemplacer = (seances || []).filter((s) => s.statut === 'Remplaçant recherché');

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Vie de la chorale"
        title="Planning"
        subtitle="Répétitions, cultes et dirigeants de la semaine. Un dirigeant empêché le signale ici, un collègue prend le relais."
      >
        {direction && (
          <button onClick={() => setNouvelle({ date: isoJour(lundi), type: 'Répétition', section: 'Toute la chorale', heure: '', titre: '' })} className="btn-secondary">
            <CalendarPlus size={16} /> Séance ponctuelle
          </button>
        )}
      </PageHeader>

      {/* Navigation entre semaines */}
      <div className="card py-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setLundi(ajouterJours(lundi, -7))} className="icon-btn" aria-label="Semaine précédente"><ChevronLeft size={18} /></button>
          <button onClick={() => setLundi(ajouterJours(lundi, 7))} className="icon-btn" aria-label="Semaine suivante"><ChevronRight size={18} /></button>
          {!cetteSemaine && <button onClick={() => setLundi(lundiDe())} className="btn-ghost btn-sm">Cette semaine</button>}
        </div>
        <div className="sm:ml-2">
          <p className="font-display text-lg font-semibold text-cream-50">{titreSemaine}</p>
          {cetteSemaine && <p className="text-xs text-coral-300">Semaine en cours</p>}
        </div>
      </div>

      {aRemplacer.length > 0 && (
        <div className="callout-warn">
          <AlertTriangle size={18} className="text-rose-300 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-cream-50">{aRemplacer.length === 1 ? 'Une séance cherche un dirigeant remplaçant' : `${aRemplacer.length} séances cherchent un dirigeant remplaçant`}</p>
            <p className="text-cream-300 mt-0.5">{direction ? 'Si vous êtes disponible, cliquez sur « Je prends le relais ».' : 'Les dirigeants ont été prévenus.'}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-6 items-start">
        {/* Jours de la semaine */}
        <div className="card p-0 overflow-hidden">
          {seances === null ? <Loader /> : seances.length === 0 ? (
            <div className="text-center py-16 px-6">
              <div className="empty-state-icon"><CalendarPlus size={28} /></div>
              <h3 className="section-title mb-1">Aucune séance prévue cette semaine</h3>
              <p className="muted max-w-md mx-auto">
                {direction ? 'Créez la semaine type en un clic : répétitions du mardi, du samedi et du dimanche, cultes du mercredi, du jeudi et du dimanche.' : 'Le planning de cette semaine n\'a pas encore été publié.'}
              </p>
              {direction && (
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <button onClick={() => generer(1)} className="btn-primary"><CalendarPlus size={16} /> Créer cette semaine</button>
                  <button onClick={() => generer(4)} className="btn-secondary">Créer 4 semaines</button>
                </div>
              )}
            </div>
          ) : (
            JOURS.map((nomJour, i) => {
              const date = ajouterJours(lundi, i);
              const liste = parJour[isoJour(date)] || [];
              const estAujourdhui = isoJour(date) === isoJour();
              return (
                <div key={nomJour} className={`flex gap-4 sm:gap-6 px-4 sm:px-6 py-5 border-b border-navy-700/50 last:border-b-0 ${estAujourdhui ? 'bg-coral-500/[0.04]' : ''}`}>
                  <div className="w-14 shrink-0 text-center pt-1">
                    <p className={`text-[11px] font-semibold uppercase tracking-wider ${estAujourdhui ? 'text-coral-300' : 'text-cream-400'}`}>{nomJour.slice(0, 3)}</p>
                    <p className={`font-display text-2xl font-semibold ${estAujourdhui ? 'text-coral-300' : liste.length ? 'text-cream-50' : 'text-navy-500'}`}>{date.getDate()}</p>
                  </div>
                  <div className="flex-1 min-w-0 space-y-3">
                    {liste.length === 0 && <p className="text-sm text-navy-500 pt-3">Pas de séance</p>}
                    {liste.map((s) => (
                      <SeanceCarte
                        key={s._id} s={s} moi={moi} direction={direction}
                        onPrendre={() => action(planningService.prendre(s._id), s.statut === 'Remplaçant recherché' ? 'Merci ! Vous prenez le relais' : 'Vous dirigerez cette séance')}
                        onDesister={() => { setMotif(''); setDesistement(s); }}
                        onModifier={() => setEdition({
                          _id: s._id, titre: s.titre || '', heure: s.heure || '', section: s.section, statut: s.statut,
                          dirigeant: s.dirigeant?._id || '', instrumentalePreste: !!s.instrumentalePreste,
                          chants: (s.chants || []).map((c) => c._id), notes: s.notes || '', type: s.type, date: s.date
                        })}
                        onSupprimer={() => { if (confirm('Supprimer cette séance du planning ?')) action(planningService.remove(s._id), 'Séance supprimée'); }}
                      />
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Colonne latérale */}
        <div className="space-y-6">
          <div className="card">
            <h2 className="section-title mb-1">Dirigeants</h2>
            <p className="text-xs text-cream-400 mb-4">Séances confiées cette semaine</p>
            {dirigeants.length === 0 ? (
              <p className="text-sm text-cream-400">Aucun compte dirigeant. L'administrateur peut en créer depuis la page Utilisateurs.</p>
            ) : (
              <ul className="space-y-2">
                {dirigeants.map((d) => (
                  <li key={d._id} className="flex items-center gap-3">
                    <div className="avatar w-8 h-8 text-sm">{initiale(d.nom)}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-cream-50 truncate">{d.nom}{d._id === moi && <span className="text-cream-400 font-normal"> (vous)</span>}</p>
                      {d.telephone && <a href={`tel:${d.telephone}`} className="text-xs text-cream-400 hover:text-coral-300">{d.telephone}</a>}
                    </div>
                    <span className={charge[d._id] ? 'tag-coral' : 'tag-muted'}>{charge[d._id] || 0}</span>
                  </li>
                ))}
              </ul>
            )}
            {direction && <Link to="/salon" className="btn-secondary btn-sm w-full justify-center mt-5">Ouvrir le salon des dirigeants</Link>}
          </div>

          <div className="card">
            <h2 className="section-title mb-4">Semaine type</h2>
            <dl className="space-y-3 text-sm">
              {[
                ['Mardi', 'Répétition'],
                ['Mercredi', 'Culte, à partir de 15 h'],
                ['Jeudi', 'Culte'],
                ['Samedi', 'Répétition'],
                ['Dimanche', 'Culte (chorale instrumentale possible), puis répétition après le culte']
              ].map(([j, t]) => (
                <div key={j} className="flex gap-3">
                  <dt className="w-20 shrink-0 font-semibold text-cream-100">{j}</dt>
                  <dd className="text-cream-400">{t}</dd>
                </div>
              ))}
            </dl>
            {direction && seances?.length > 0 && (
              <button onClick={() => generer(4)} className="btn-ghost btn-sm mt-4 -ml-3">Préparer les 4 semaines suivantes</button>
            )}
          </div>
        </div>
      </div>

      {/* Modifier une séance */}
      {edition && (
        <Modal title="Modifier la séance" onClose={() => setEdition(null)} size="max-w-xl">
          <form onSubmit={enregistrerEdition} className="p-6 space-y-5">
            <p className="text-sm text-cream-400 capitalize">{edition.type} · {formatDate(edition.date)}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Intitulé</label>
                <input className="input" value={edition.titre} onChange={(e) => setEdition({ ...edition, titre: e.target.value })} />
              </div>
              <div>
                <label className="label">Heure</label>
                <input className="input" placeholder="15:00 ou « Après le culte »" value={edition.heure} onChange={(e) => setEdition({ ...edition, heure: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Dirigeant</label>
                <select className="input" value={edition.dirigeant} onChange={(e) => setEdition({ ...edition, dirigeant: e.target.value })}>
                  <option value="">— À pourvoir —</option>
                  {dirigeants.map((d) => <option key={d._id} value={d._id}>{d.nom}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Qui chante</label>
                <select className="input" value={edition.section} onChange={(e) => setEdition({ ...edition, section: e.target.value })}>
                  <option>Toute la chorale</option>
                  <option value="Voix">Chorale voix</option>
                  <option value="Instrumentale">Chorale instrumentale</option>
                </select>
              </div>
            </div>
            {edition.type === 'Culte' && (
              <label className="flex items-center gap-3 surface p-3 cursor-pointer">
                <input type="checkbox" checked={edition.instrumentalePreste} onChange={(e) => setEdition({ ...edition, instrumentalePreste: e.target.checked })} />
                <span className="text-sm text-cream-100">La chorale instrumentale preste aussi</span>
              </label>
            )}
            <div>
              <label className="label">Cantiques prévus ({edition.chants.length})</label>
              <div className="max-h-44 overflow-y-auto surface p-2 space-y-0.5">
                {chants.length === 0 && <p className="text-sm text-cream-400 p-2">Le répertoire est vide.</p>}
                {chants.map((c) => (
                  <label key={c._id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-navy-750 cursor-pointer">
                    <input type="checkbox" checked={edition.chants.includes(c._id)}
                      onChange={() => setEdition({ ...edition, chants: edition.chants.includes(c._id) ? edition.chants.filter((x) => x !== c._id) : [...edition.chants, c._id] })} />
                    <span className="text-sm text-cream-100">{c.numero && <span className="text-cream-400">n° {c.numero} · </span>}{c.titre}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Notes</label>
              <textarea className="input" rows="2" value={edition.notes} onChange={(e) => setEdition({ ...edition, notes: e.target.value })} />
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={edition.statut === 'Annulée'} onChange={(e) => setEdition({ ...edition, statut: e.target.checked ? 'Annulée' : (edition.dirigeant ? 'Confirmée' : 'À pourvoir') })} />
              <span className="text-sm text-cream-200">Séance annulée</span>
            </label>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setEdition(null)} className="btn-secondary flex-1 justify-center">Annuler</button>
              <button type="submit" className="btn-primary flex-1 justify-center">Enregistrer</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Signaler une indisponibilité */}
      {desistement && (
        <Modal title="Signaler mon indisponibilité" onClose={() => setDesistement(null)}>
          <form onSubmit={confirmerDesistement} className="p-6 space-y-5">
            <div className="callout-coral">
              <UserX size={18} className="text-coral-300 shrink-0 mt-0.5" />
              <p>
                Vous ne pourrez pas diriger la <strong className="text-cream-50">{(desistement.titre || desistement.type).toLowerCase()}</strong> du {formatDate(desistement.date)}.
                Les autres dirigeants seront prévenus dans le salon et par email pour prendre le relais.
              </p>
            </div>
            <div>
              <label className="label">Motif (facultatif)</label>
              <input className="input" placeholder="Ex. voyage, maladie, obligation professionnelle" value={motif} onChange={(e) => setMotif(e.target.value)} />
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setDesistement(null)} className="btn-secondary flex-1 justify-center">Annuler</button>
              <button type="submit" className="btn-primary flex-1 justify-center">Prévenir les dirigeants</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Séance ponctuelle */}
      {nouvelle && (
        <Modal title="Ajouter une séance" onClose={() => setNouvelle(null)}>
          <form onSubmit={creer} className="p-6 space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Date *</label>
                <input type="date" className="input" value={nouvelle.date} onChange={(e) => setNouvelle({ ...nouvelle, date: e.target.value })} required />
              </div>
              <div>
                <label className="label">Type *</label>
                <select className="input" value={nouvelle.type} onChange={(e) => setNouvelle({ ...nouvelle, type: e.target.value })}>
                  <option>Répétition</option>
                  <option>Culte</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Heure</label>
                <input className="input" value={nouvelle.heure} onChange={(e) => setNouvelle({ ...nouvelle, heure: e.target.value })} placeholder="17:00" />
              </div>
              <div>
                <label className="label">Qui chante</label>
                <select className="input" value={nouvelle.section} onChange={(e) => setNouvelle({ ...nouvelle, section: e.target.value })}>
                  <option>Toute la chorale</option>
                  <option value="Voix">Chorale voix</option>
                  <option value="Instrumentale">Chorale instrumentale</option>
                </select>
              </div>
            </div>
            <div>
              <label className="label">Intitulé</label>
              <input className="input" value={nouvelle.titre} onChange={(e) => setNouvelle({ ...nouvelle, titre: e.target.value })} placeholder="Ex. Répétition spéciale de Noël" />
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setNouvelle(null)} className="btn-secondary flex-1 justify-center">Annuler</button>
              <button type="submit" className="btn-primary flex-1 justify-center">Ajouter</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function SeanceCarte({ s, moi, direction, onPrendre, onDesister, onModifier, onSupprimer }) {
  const estMoi = s.dirigeant?._id === moi;
  const annulee = s.statut === 'Annulée';
  const recherche = s.statut === 'Remplaçant recherché';
  const date = String(s.date).slice(0, 10);

  return (
    <div className={`surface p-4 ${recherche ? 'border-rose-400/40' : ''} ${annulee ? 'opacity-50' : ''} ${estMoi ? 'ring-1 ring-coral-500/40' : ''}`}>
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <div className="flex-1 min-w-[180px]">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className={typeTag[s.type]}>{s.type}</span>
            {s.section !== 'Toute la chorale' && <span className="tag-muted">{s.section === 'Voix' ? <Mic2 size={11} /> : <Guitar size={11} />} {s.section === 'Voix' ? 'Chorale voix' : 'Instrumentale'}</span>}
            {s.instrumentalePreste && <span className="tag-sky"><Guitar size={11} /> Instrumentale</span>}
          </div>
          <p className={`font-semibold text-cream-50 ${annulee ? 'line-through' : ''}`}>{s.titre || s.type}</p>
          <p className="text-sm text-cream-400 flex items-center gap-1.5 mt-0.5">
            <Clock size={13} /> {s.heure || 'Horaire à préciser'}
            {s.chants?.length > 0 && <span className="text-navy-400"> · {s.chants.length} cantique{s.chants.length > 1 ? 's' : ''}</span>}
          </p>
        </div>
        <span className={statutTag[s.statut]}>{s.statut}</span>
      </div>

      {/* Dirigeant */}
      <div className="mt-3 pt-3 border-t border-navy-700/50 flex flex-wrap items-center gap-3">
        {s.dirigeant ? (
          <div className="flex items-center gap-2">
            <div className="avatar w-7 h-7 text-xs">{initiale(s.dirigeant.nom)}</div>
            <span className="text-sm text-cream-100">Dirigé par <strong className="text-cream-50">{estMoi ? 'vous' : s.dirigeant.nom}</strong></span>
          </div>
        ) : (
          <span className="text-sm text-cream-400">
            {recherche
              ? <>{s.dirigeantInitial?.nom || 'Le dirigeant'} est indisponible{s.motifIndisponibilite && <> : <em>{s.motifIndisponibilite}</em></>}</>
              : 'Aucun dirigeant pour le moment'}
          </span>
        )}

        <div className="flex flex-wrap items-center gap-1.5 ml-auto">
          {direction && !annulee && !s.dirigeant && (
            <button onClick={onPrendre} className="btn-primary btn-sm"><Hand size={14} /> {recherche ? 'Je prends le relais' : 'Je dirige'}</button>
          )}
          {estMoi && !annulee && (
            <button onClick={onDesister} className="btn-secondary btn-sm"><UserX size={14} /> Je suis indisponible</button>
          )}
          {direction && (
            <>
              <Link to={`/presences/nouveau?date=${date}&type=${encodeURIComponent(s.type)}&seance=${s._id}`} className="icon-btn" title="Faire le pointage"><ClipboardCheck size={16} /></Link>
              <Link to={`/partitions?nouveau=1&seance=${s._id}&date=${date}`} className="icon-btn" title="Demander les partitions"><FileMusic size={16} /></Link>
              <button onClick={onModifier} className="icon-btn" title="Modifier"><Pencil size={16} /></button>
              <button onClick={onSupprimer} className="icon-btn-danger" title="Supprimer"><Trash2 size={16} /></button>
            </>
          )}
        </div>
      </div>
      {s.notes && <p className="mt-2 text-xs text-cream-400 italic">{s.notes}</p>}
    </div>
  );
}
