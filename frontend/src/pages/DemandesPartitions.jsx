import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, FileMusic, FileText, Send, Search, Check, Trash2, CalendarDays, MessageSquare, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { demandeService } from '../services/demandeService';
import { userService } from '../services/userService';
import { chantService } from '../services/chantService';
import { planningService } from '../services/planningService';
import { useAuth } from '../context/AuthContext';
import { useActivite } from '../context/ActiviteContext';
import { peut, isPartitions } from '../utils/roles';
import { emplacementDe } from '../components/PartitionForm';
import { PageHeader, EmptyState } from '../components/ui';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import { statutTag, formatDate, initiale, depuis, isoJour, FORMATS, formatTag } from '../theme';

const ETAPES = ['Envoyée', 'Lue', 'En préparation', 'Prête'];

function Etapes({ statut }) {
  const idx = ETAPES.indexOf(statut);
  return (
    <ol className="flex items-center gap-1.5">
      {ETAPES.map((e, i) => (
        <li key={e} className="flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${i <= idx ? (statut === 'Prête' ? 'bg-sage-400' : 'bg-coral-500') : 'bg-navy-600'}`} title={e} />
          {i < ETAPES.length - 1 && <span className={`w-5 h-px ${i < idx ? 'bg-coral-500/60' : 'bg-navy-600'}`} />}
        </li>
      ))}
    </ol>
  );
}

export default function DemandesPartitions() {
  const { user } = useAuth();
  const { rafraichir } = useActivite();
  const direction = peut(user, 'demandes.creer');
  const gestionnaire = isPartitions(user);
  const [params, setParams] = useSearchParams();
  const [demandes, setDemandes] = useState(null);
  const [onglet, setOnglet] = useState('cours');
  const [ouverte, setOuverte] = useState(null);
  const [form, setForm] = useState(null);

  const charger = () => demandeService.getAll().then(({ data }) => setDemandes(data)).catch(() => setDemandes([]));
  useEffect(() => { charger(); }, []);

  // Ouverture directe du formulaire depuis le planning ou la recherche rapide
  useEffect(() => {
    if (params.get('nouveau') && direction) {
      setForm({ seance: params.get('seance') || '', date: params.get('date') || '', chorale: params.get('chorale') || 'Voix' });
      setParams({}, { replace: true });
    }
  }, [params, direction, setParams]);

  const filtrees = useMemo(() => (demandes || []).filter((d) =>
    onglet === 'cours' ? d.statut !== 'Prête' : onglet === 'pretes' ? d.statut === 'Prête' : true
  ), [demandes, onglet]);

  const ouvrir = async (d) => {
    try { const { data } = await demandeService.getOne(d._id); setOuverte(data); charger(); rafraichir(); }
    catch { toast.error('Impossible d\'ouvrir la demande'); }
  };

  const nb = (f) => (demandes || []).filter(f).length;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Coordination"
        title="Demandes de partitions"
        subtitle={gestionnaire
          ? 'Les cantiques que les dirigeants vous demandent de préparer, avec la date à laquelle ils seront chantés.'
          : 'Transmettez à l\'avance la liste des cantiques au gestionnaire des partitions pour qu\'il prépare le nécessaire.'}
      >
        {direction && <button onClick={() => setForm({ seance: '', date: '' })} className="btn-primary"><Plus size={16} /> Nouvelle demande</button>}
      </PageHeader>

      <div className="tabs">
        {[['cours', 'En cours', nb((d) => d.statut !== 'Prête')], ['pretes', 'Prêtes', nb((d) => d.statut === 'Prête')], ['toutes', 'Toutes', nb(() => true)]].map(([k, l, n]) => (
          <button key={k} onClick={() => setOnglet(k)} className={`tab ${onglet === k ? 'tab-active' : ''}`}>
            {l} <span className="ml-1 text-xs text-navy-400">{n}</span>
          </button>
        ))}
      </div>

      {demandes === null ? <Loader /> : filtrees.length === 0 ? (
        <EmptyState
          icon={FileMusic}
          title={onglet === 'pretes' ? 'Aucune demande prête' : 'Aucune demande en cours'}
          text={direction ? 'Créez une demande pour transmettre les cantiques d\'une répétition ou d\'un culte.' : 'Vous serez prévenu dès qu\'un dirigeant vous enverra une liste de cantiques.'}
        >
          {direction && <button onClick={() => setForm({ seance: '', date: '' })} className="btn-primary"><Plus size={16} /> Nouvelle demande</button>}
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtrees.map((d) => {
            const nonLue = gestionnaire && d.statut === 'Envoyée';
            return (
              <button key={d._id} onClick={() => ouvrir(d)} className={`card card-hover text-left ${nonLue ? 'ring-1 ring-coral-500/50' : ''}`}>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="date-tile w-14 h-14">
                    <span className="text-[10px] font-semibold uppercase tracking-wider">{formatDate(d.pourLe, { month: 'short' })}</span>
                    <span className="font-display text-xl font-semibold leading-none text-cream-50">{formatDate(d.pourLe, { day: 'numeric' })}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-cream-50 truncate">{d.objet}</p>
                    <p className="text-sm text-cream-400">
                      {gestionnaire ? <>De <span className="text-cream-200">{d.de?.nom}</span></> : <>Pour <span className="text-cream-200">{d.a?.nom}</span></>}
                      {d.chorale === 'Instrumentale' && <span className="text-sky-300"> · instrumentale</span>}
                      {' · '}{depuis(d.createdAt)}
                    </p>
                  </div>
                  <span className={statutTag[d.statut]}>{nonLue ? 'Nouvelle' : d.statut}</span>
                </div>
                <ul className="space-y-1 mb-4">
                  {d.chants.slice(0, 4).map((c) => (
                    <li key={c._id} className="flex items-center gap-2 text-sm text-cream-200">
                      {c.partitions?.length ? <FileText size={13} className="text-sage-300" /> : <AlertCircle size={13} className="text-gold-300" />}
                      <span className="truncate">{c.numero && <span className="text-cream-400">n° {c.numero} · </span>}{c.titre}</span>
                    </li>
                  ))}
                  {d.chants.length > 4 && <li className="text-xs text-cream-400 pl-5">et {d.chants.length - 4} autre{d.chants.length - 4 > 1 ? 's' : ''}</li>}
                </ul>
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-navy-700/50">
                  <Etapes statut={d.statut} />
                  {(d.chantsPrets?.length > 0 && d.statut !== 'Prête') && (
                    <span className="text-xs text-cream-300 tabular-nums">{d.chantsPrets.length}/{d.chants.length} prêts</span>
                  )}
                  {d.format && d.format !== 'Indifférent' && <span className={`${formatTag[d.format] || 'tag-muted'} ml-auto`}>{d.format}</span>}
                  {d.echanges?.length > 0 && <span className="text-xs text-cream-400 flex items-center gap-1"><MessageSquare size={12} /> {d.echanges.length}</span>}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {form && <NouvelleDemande initial={form} onClose={() => setForm(null)} onCree={() => { setForm(null); charger(); rafraichir(); }} />}
      {ouverte && (
        <DetailDemande
          d={ouverte} user={user}
          onClose={() => setOuverte(null)}
          onMaj={(maj) => { setOuverte(maj); charger(); rafraichir(); }}
          onSupprime={() => { setOuverte(null); charger(); }}
        />
      )}
    </div>
  );
}

function NouvelleDemande({ initial, onClose, onCree }) {
  const [equipe, setEquipe] = useState([]);
  const [chants, setChants] = useState([]);
  const [q, setQ] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [f, setF] = useState({ objet: '', pourLe: initial.date || isoJour(), a: '', chants: [], message: '', seance: initial.seance || '', format: 'Indifférent', exemplaires: '', chorale: initial.chorale || 'Voix' });

  useEffect(() => {
    userService.equipe().then(({ data }) => {
      setEquipe(data);
      const g = data.filter((u) => u.role === 'partitions' && (u.chorales?.length ? u.chorales : ['Voix']).includes(initial.chorale || 'Voix'));
      if (g.length === 1) setF((x) => ({ ...x, a: g[0]._id }));
    });
    chantService.getAll().then(({ data }) => setChants(data));
    // Pré-remplissage depuis une séance du planning
    if (initial.seance && initial.date) {
      planningService.getAll({ debut: initial.date, fin: initial.date }).then(({ data }) => {
        const s = data.find((x) => x._id === initial.seance);
        if (s) setF((x) => ({ ...x, objet: `${s.titre || s.type} du ${formatDate(s.date)}`, chants: s.chants?.map((c) => c._id) || x.chants, chorale: s.section === 'Instrumentale' ? 'Instrumentale' : x.chorale }));
      });
    }
  }, [initial.seance, initial.date]);

  // Le gestionnaire des partitions de la chorale concernée (voix ou instrumentale)
  const gestionnaires = equipe.filter((u) => u.role === 'partitions' && (u.chorales?.length ? u.chorales : ['Voix']).includes(f.chorale));
  const visibles = chants.filter((c) => `${c.numero || ''} ${c.titre}`.toLowerCase().includes(q.toLowerCase()));
  const basculer = (id) => setF({ ...f, chants: f.chants.includes(id) ? f.chants.filter((x) => x !== id) : [...f.chants, id] });

  const envoyer = async (e) => {
    e.preventDefault();
    if (!f.chants.length) return toast.error('Choisissez au moins un cantique');
    setEnvoi(true);
    try { await demandeService.create(f); toast.success('Demande envoyée au gestionnaire des partitions'); onCree(); }
    catch (err) { toast.error(err.response?.data?.message || 'Envoi impossible'); }
    finally { setEnvoi(false); }
  };

  return (
    <Modal title="Nouvelle demande de partitions" onClose={onClose} size="max-w-2xl">
      <form onSubmit={envoyer} className="p-6 space-y-5">
        {gestionnaires.length === 0 && (
          <div className="callout-info">
            <AlertCircle size={16} className="text-sky-300 shrink-0 mt-0.5" />
            <p>Aucun compte « Gestionnaire des partitions » n'existe encore. L'administrateur peut en créer un depuis la page Utilisateurs.</p>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-4">
          <div>
            <label className="label">Objet *</label>
            <input className="input" required value={f.objet} onChange={(e) => setF({ ...f, objet: e.target.value })} placeholder="Ex. Culte du dimanche 21 décembre" />
          </div>
          <div>
            <label className="label">Pour le *</label>
            <input type="date" className="input" required value={f.pourLe} onChange={(e) => setF({ ...f, pourLe: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="label">Pour la</label>
          <div className="segmented">
            {[['Voix', 'Chorale voix'], ['Instrumentale', 'Chorale instrumentale']].map(([v, l]) => (
              <button type="button" key={v} onClick={() => setF({ ...f, chorale: v, a: '' })} className={`segment ${f.chorale === v ? 'segment-active' : ''}`}>{l}</button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Destinataire *</label>
          <select className="input" required value={f.a} onChange={(e) => setF({ ...f, a: e.target.value })}>
            <option value="">{gestionnaires.length ? '— Choisir —' : '— Aucun gestionnaire pour cette chorale —'}</option>
            {gestionnaires.map((u) => <option key={u._id} value={u._id}>{u.nom}</option>)}
          </select>
        </div>
        <div>
          <div className="flex items-end justify-between mb-1.5">
            <label className="label mb-0">Cantiques à préparer * ({f.chants.length})</label>
            <span className="text-[11px] text-cream-400 flex items-center gap-3">
              <span className="flex items-center gap-1"><FileText size={11} className="text-sage-300" /> PDF disponible</span>
              <span className="flex items-center gap-1"><AlertCircle size={11} className="text-gold-300" /> Sans partition</span>
            </span>
          </div>
          <div className="relative mb-2">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
            <input className="input pl-10 py-2" placeholder="Filtrer par titre ou numéro…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="max-h-56 overflow-y-auto surface p-1.5 space-y-0.5">
            {visibles.length === 0 && <p className="text-sm text-cream-400 p-3">Aucun cantique trouvé.</p>}
            {visibles.map((c) => {
              const coche = f.chants.includes(c._id);
              return (
                <button type="button" key={c._id} onClick={() => basculer(c._id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${coche ? 'bg-coral-500/10' : 'hover:bg-navy-750'}`}>
                  <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${coche ? 'bg-coral-500 border-coral-500 text-navy-950' : 'border-navy-500'}`}>{coche && <Check size={13} strokeWidth={3} />}</span>
                  <span className="flex-1 text-sm text-cream-100 truncate">{c.numero && <span className="text-cream-400">n° {c.numero} · </span>}{c.titre}</span>
                  {c.partitions?.length ? <FileText size={14} className="text-sage-300" /> : <AlertCircle size={14} className="text-gold-300" />}
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_160px] gap-4">
          <div>
            <label className="label">Format souhaité</label>
            <select className="input" value={f.format} onChange={(e) => setF({ ...f, format: e.target.value })}>
              <option>Indifférent</option>
              {FORMATS.map((x) => <option key={x}>{x}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Exemplaires</label>
            <input type="number" min="1" className="input" value={f.exemplaires} onChange={(e) => setF({ ...f, exemplaires: e.target.value })} placeholder="Ex. 25" />
          </div>
        </div>
        <div>
          <label className="label">Message</label>
          <textarea className="input" rows="3" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="Ex. Prévoir la partition de clavier pour la chorale instrumentale." />
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Annuler</button>
          <button type="submit" disabled={envoi || !gestionnaires.length} className="btn-primary flex-1 justify-center"><Send size={16} /> {envoi ? 'Envoi…' : 'Envoyer la demande'}</button>
        </div>
      </form>
    </Modal>
  );
}

function DetailDemande({ d, user, onClose, onMaj, onSupprime }) {
  const [reponse, setReponse] = useState('');
  const moi = user?._id || user?.id;
  const estAuteur = d.de?._id === moi;
  const peutChanger = d.a?._id === moi || user?.role === 'admin';

  const prets = (d.chantsPrets || []).map((x) => x._id || x);
  const basculer = async (chantId) => {
    try { const { data } = await demandeService.basculerChant(d._id, chantId); onMaj(data); if (data.statut === 'Prête') toast.success('Tout est prêt : le dirigeant est prévenu'); }
    catch (err) { toast.error(err.response?.data?.message || 'Action impossible'); }
  };

  const statut = async (s) => {
    try { const { data } = await demandeService.statut(d._id, s); onMaj(data); toast.success(s === 'Prête' ? 'Le dirigeant voit que tout est prêt' : `Statut : ${s}`); }
    catch (err) { toast.error(err.response?.data?.message || 'Action impossible'); }
  };
  const repondre = async (e) => {
    e.preventDefault();
    if (!reponse.trim()) return;
    try { const { data } = await demandeService.repondre(d._id, reponse); onMaj(data); setReponse(''); }
    catch (err) { toast.error(err.response?.data?.message || 'Envoi impossible'); }
  };
  const supprimer = async () => {
    if (!confirm('Supprimer cette demande ?')) return;
    try { await demandeService.remove(d._id); toast.success('Demande supprimée'); onSupprime(); }
    catch (err) { toast.error(err.response?.data?.message || 'Suppression impossible'); }
  };

  return (
    <Modal title={d.objet} onClose={onClose} size="max-w-2xl">
      <div className="p-6 space-y-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <span className="flex items-center gap-2 text-cream-200 capitalize"><CalendarDays size={15} className="text-coral-400" /> {formatDate(d.pourLe, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
          <span className="text-cream-400">De <strong className="text-cream-100">{d.de?.nom}</strong> à <strong className="text-cream-100">{d.a?.nom}</strong></span>
          <span className={statutTag[d.statut]}>{d.statut}</span>
        </div>

        {(d.format && d.format !== 'Indifférent') || d.exemplaires ? (
          <div className="flex flex-wrap gap-2">
            {d.format && d.format !== 'Indifférent' && <span className={formatTag[d.format] || 'tag-muted'}>Format : {d.format}</span>}
            {d.exemplaires && <span className="tag-muted">{d.exemplaires} exemplaire{d.exemplaires > 1 ? 's' : ''}</span>}
          </div>
        ) : null}

        {d.message && <blockquote className="pl-4 border-l-2 border-coral-500/60 text-cream-200 whitespace-pre-line">{d.message}</blockquote>}

        <div>
          <p className="label">Cantiques ({prets.length}/{d.chants.length} prêts)</p>
          <ol className="space-y-2">
            {d.chants.map((c, i) => {
              const pret = prets.includes(c._id);
              const souhaitee = c.partitions?.filter((p) => !d.format || d.format === 'Indifférent' || p.format === d.format) || [];
              const affichees = souhaitee.length ? souhaitee : c.partitions || [];
              return (
                <li key={c._id} className={`surface p-3 flex items-start gap-3 ${pret ? 'border-sage-400/40' : ''}`}>
                  {peutChanger ? (
                    <button onClick={() => basculer(c._id)} aria-pressed={pret} title={pret ? 'Marquer comme à préparer' : 'Marquer comme prêt'}
                      className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 transition-colors ${pret ? 'bg-sage-400 border-sage-400 text-navy-950' : 'border-navy-500 text-cream-400 hover:border-sage-400'}`}>
                      {pret ? <Check size={14} strokeWidth={3} /> : <span className="text-xs font-semibold">{i + 1}</span>}
                    </button>
                  ) : (
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-display font-semibold shrink-0 ${pret ? 'bg-sage-400/20 text-sage-300' : 'bg-coral-500/15 text-coral-300'}`}>{pret ? <Check size={14} /> : i + 1}</span>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold truncate ${pret ? 'text-cream-300' : 'text-cream-50'}`}>{c.numero && <span className="text-cream-400 font-normal">n° {c.numero} · </span>}{c.titre}</p>
                    {affichees.length ? (
                      <ul className="mt-1 space-y-0.5">
                        {affichees.map((p) => (
                          <li key={p._id} className="text-xs text-cream-400 flex items-center gap-1.5 flex-wrap">
                            <span className={formatTag[p.format] || 'tag-muted'}>{p.format || 'Partition libre'}</span>
                            <span className="truncate">{emplacementDe(p) || 'Rangement non précisé'}</span>
                            {p.url && <a href={p.url} target="_blank" rel="noreferrer" className="text-sage-300 hover:underline inline-flex items-center gap-1"><FileText size={11} /> PDF</a>}
                          </li>
                        ))}
                      </ul>
                    ) : <p className="text-xs text-gold-300 mt-1">Aucune partition classée pour ce cantique</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {peutChanger && (
          <div>
            <p className="label">Avancement</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ETAPES.map((e) => (
                <button key={e} onClick={() => statut(e)} disabled={d.statut === e}
                  className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${d.statut === e ? 'bg-coral-500/15 border-coral-500/50 text-coral-200' : 'border-navy-700 text-cream-300 hover:border-navy-500 hover:text-cream-50'}`}>
                  {e === 'Prête' && <Check size={13} className="inline mr-1" />}{e}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <p className="label">Échanges</p>
          {d.echanges?.length ? (
            <div className="space-y-3 mb-3">
              {d.echanges.map((x) => (
                <div key={x._id} className="flex gap-3">
                  <div className="avatar w-7 h-7 text-xs">{initiale(x.auteur?.nom)}</div>
                  <div className="flex-1">
                    <p className="text-xs text-cream-400"><strong className="text-cream-200">{x.auteur?.nom}</strong> · {depuis(x.date)}</p>
                    <p className="text-sm text-cream-100 whitespace-pre-line">{x.texte}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-cream-400 mb-3">Aucun échange. Posez une question ou confirmez la réception.</p>}
          <form onSubmit={repondre} className="flex gap-2">
            <input className="input" value={reponse} onChange={(e) => setReponse(e.target.value)} placeholder="Votre réponse…" />
            <button className="btn-primary" disabled={!reponse.trim()} aria-label="Envoyer"><Send size={16} /></button>
          </form>
        </div>

        {(estAuteur || ['admin', 'responsable'].includes(user?.role)) && (
          <div className="pt-4 border-t border-navy-700/60 flex justify-end">
            <button onClick={supprimer} className="btn-danger btn-sm"><Trash2 size={14} /> Supprimer la demande</button>
          </div>
        )}
      </div>
    </Modal>
  );
}
