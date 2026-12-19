import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Music, CalendarClock, Pencil, Trash2, Send, Upload, Mic, Check, RotateCcw, FileText, Headphones, Lock, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { devoirService } from '../services/devoirService';
import { choristeService } from '../services/choristeService';
import { useAuth } from '../context/AuthContext';
import { useActivite } from '../context/ActiviteContext';
import { peut } from '../utils/roles';
import { FormulaireDevoir, echeance, Cibles } from './Devoirs';
import Enregistreur from '../components/Enregistreur';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import { FileDrop, ProgressUpload } from '../components/ui';
import { statutTag, pupitreTag, initiale, nomComplet, depuis, tailleFichier, sectionsDe } from '../theme';

export default function DevoirDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { rafraichir } = useActivite();
  const direction = peut(user, 'devoirs.donner');
  const [d, setD] = useState(null);
  const [edition, setEdition] = useState(false);

  const charger = () => devoirService.getOne(id).then(({ data }) => setD(data)).catch(() => toast.error('Devoir introuvable'));
  useEffect(() => { charger(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!d) return <Loader />;
  const e = echeance(d.dateLimite);

  const supprimer = async () => {
    if (!confirm('Supprimer ce devoir et tous les audios rendus ?')) return;
    await devoirService.remove(d._id);
    toast.success('Devoir supprimé');
    navigate('/devoirs');
  };

  return (
    <div className="space-y-8">
      <Link to="/devoirs" className="back-link"><ArrowLeft size={16} /> Tous les devoirs</Link>

      {/* Consigne */}
      <div className="card">
        <div className="flex flex-col lg:flex-row lg:items-start gap-6">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className={statutTag[d.statut]}>{d.statut}</span>
              <Cibles d={d} />
            </div>
            <h1 className="page-title">{d.titre}</h1>
            <p className="text-sm text-cream-400 mt-2">Donné par {d.creePar?.nom || 'le dirigeant'} · {depuis(d.createdAt)}</p>
          </div>
          {direction && d.modifiable && (
            <div className="flex gap-2 shrink-0">
              <button onClick={() => setEdition(true)} className="btn-secondary"><Pencil size={16} /> Modifier</button>
              <button onClick={supprimer} className="btn-danger" aria-label="Supprimer"><Trash2 size={16} /></button>
            </div>
          )}
        </div>

        <div className="mt-6 pt-6 divider grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
          <div>
            <p className="label">Consignes</p>
            <p className="text-cream-100 leading-relaxed whitespace-pre-line">{d.consignes}</p>
          </div>
          <div className="space-y-3">
            <div className="surface p-4">
              <p className={`text-sm flex items-center gap-2 ${d.statut === 'Clôturé' ? 'text-cream-400' : e.ton}`}><CalendarClock size={15} /> {d.statut === 'Clôturé' ? 'Devoir clôturé' : e.texte}</p>
            </div>
            {d.chant && (
              <Link to={`/chants/${d.chant._id}`} className="surface p-4 flex items-center gap-3 hover:border-navy-500 transition-colors">
                <div className="tile-coral w-9 h-9"><Music size={16} /></div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-cream-50 truncate">{d.chant.titre}</p>
                  <p className="text-xs text-cream-400">{d.chant.partitions?.length ? `${d.chant.partitions.length} partition${d.chant.partitions.length > 1 ? 's' : ''}` : 'Voir le cantique'}</p>
                </div>
                {d.chant.partitions?.length > 0 && <FileText size={16} className="text-sage-300" />}
              </Link>
            )}
            {d.audioReference && (
              <div className="surface p-4">
                <p className="text-xs text-cream-400 mb-2 flex items-center gap-1.5"><Headphones size={13} /> Audio de référence : {d.audioReference.titre}</p>
                <audio controls preload="none" src={d.audioReference.url} className="audio" />
              </div>
            )}
          </div>
        </div>
      </div>

      {direction ? <Corrections d={d} onMaj={() => { charger(); rafraichir(); }} /> : <MonRendu d={d} onMaj={() => { charger(); rafraichir(); }} />}

      {edition && <FormulaireDevoir initial={{ ...d, chant: d.chant?._id || '', audioReference: d.audioReference?._id || '' }} onClose={() => setEdition(false)} onSaved={() => { setEdition(false); charger(); }} />}
    </div>
  );
}

/** À qui le rendu a été adressé, vu par le choriste */
function libelleDestinataire(s, d) {
  const mode = s.destinataire?.mode || 'tous';
  if (mode === 'tous') return 'Adressé à tous les dirigeants';
  if (mode === 'auteur') return `Adressé en privé à ${d.creePar?.nom || 'au dirigeant'}`;
  return `Adressé en privé à ${s.destinataire?.user?.nom || 'un dirigeant'}`;
}

/* ---------- Vue choriste : envoyer son audio ---------- */
function MonRendu({ d, onMaj }) {
  const s = d.maSoumission;
  const [mode, setMode] = useState('micro');
  const [fichier, setFichier] = useState(null);
  const [message, setMessage] = useState('');
  const [progres, setProgres] = useState(null);
  const [formulaire, setFormulaire] = useState(!s);
  const [dirigeants, setDirigeants] = useState([]);
  const [destinataire, setDestinataire] = useState(s?.destinataire?.mode || (d.cible === 'Individuel' ? 'auteur' : 'tous'));
  const [destinataireUser, setDestinataireUser] = useState(s?.destinataire?.user?._id || '');

  useEffect(() => { devoirService.destinataires().then(({ data }) => setDirigeants(data)).catch(() => {}); }, []);
  const auteur = d.creePar?.nom || 'le dirigeant';
  const autres = dirigeants.filter((x) => x._id !== d.creePar?._id);

  if (d.ficheLiee === false) {
    return (
      <div className="callout-info">
        <p>Votre compte n'est pas encore relié à votre fiche de choriste. Demandez à l'administrateur de faire le lien pour pouvoir rendre vos devoirs.</p>
      </div>
    );
  }

  const envoyer = async (e) => {
    e.preventDefault();
    if (!fichier) return toast.error(mode === 'micro' ? 'Enregistrez-vous d\'abord' : 'Choisissez un fichier audio');
    if (destinataire === 'dirigeant' && !destinataireUser) return toast.error('Choisissez le dirigeant');
    const fd = new FormData();
    fd.append('file', fichier);
    if (message) fd.append('message', message);
    fd.append('destinataire', destinataire);
    if (destinataire === 'dirigeant') fd.append('destinataireUser', destinataireUser);
    setProgres(0);
    try {
      await devoirService.soumettre(d._id, fd, (p) => setProgres(Math.round((p.loaded / (p.total || 1)) * 100)));
      toast.success(destinataire === 'tous' ? 'Audio envoyé aux dirigeants' : 'Audio envoyé en privé');
      setFichier(null); setMessage(''); setFormulaire(false);
      onMaj();
    } catch (err) { toast.error(err.response?.data?.message || 'Envoi impossible'); }
    finally { setProgres(null); }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {s && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Mon rendu</h2>
            <span className={statutTag[s.statut]}>{s.statut === 'À corriger' ? 'En attente de correction' : s.statut}</span>
          </div>
          <audio controls preload="none" src={s.audioUrl} className="audio" />
          <p className="text-xs text-cream-400 mt-2">Envoyé {depuis(s.updatedAt)}{s.versions > 1 && ` · version ${s.versions}`}</p>
          <p className="text-xs text-cream-300 mt-1 flex items-center gap-1.5">
            {s.destinataire?.mode === 'tous' || !s.destinataire ? <Users size={12} /> : <Lock size={12} />}
            {libelleDestinataire(s, d)}
          </p>
          {s.correction?.corrigeLe && (
            <div className={`mt-5 ${s.statut === 'Validé' ? 'callout-info' : 'callout-warn'}`}>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <p className="font-semibold text-cream-50">Correction de {s.correction.corrigePar?.nom || 'du dirigeant'}</p>
                  {s.correction.note !== undefined && s.correction.note !== null && <span className="font-display text-lg text-cream-50">{s.correction.note}/10</span>}
                </div>
                {s.correction.commentaire && <p className="text-cream-200 whitespace-pre-line">{s.correction.commentaire}</p>}
              </div>
            </div>
          )}
          {d.statut === 'Ouvert' && !formulaire && (
            <button onClick={() => setFormulaire(true)} className={`${s.statut === 'À reprendre' ? 'btn-primary' : 'btn-secondary'} w-full justify-center mt-5`}>
              <RotateCcw size={16} /> {s.statut === 'À reprendre' ? 'Renvoyer une nouvelle version' : 'Remplacer mon audio'}
            </button>
          )}
        </div>
      )}

      {d.statut === 'Ouvert' && formulaire && (
        <form onSubmit={envoyer} className="card space-y-5">
          <h2 className="section-title">{s ? 'Nouvelle version' : 'Rendre mon devoir'}</h2>
          <div className="segmented w-full">
            <button type="button" onClick={() => { setMode('micro'); setFichier(null); }} className={`segment flex-1 flex items-center justify-center gap-2 ${mode === 'micro' ? 'segment-active' : ''}`}><Mic size={14} /> M'enregistrer</button>
            <button type="button" onClick={() => { setMode('fichier'); setFichier(null); }} className={`segment flex-1 flex items-center justify-center gap-2 ${mode === 'fichier' ? 'segment-active' : ''}`}><Upload size={14} /> Envoyer un fichier</button>
          </div>
          {mode === 'micro'
            ? <Enregistreur onFichier={setFichier} />
            : <FileDrop accept="audio/*" file={fichier} onFile={setFichier} label="Choisir un fichier audio" hint="MP3, M4A, WAV, OGG, note vocale… (50 Mo maximum)" />}
          <div>
            <label className="label">Envoyer à</label>
            <div className="space-y-2">
              {[
                ['auteur', `Seulement à ${auteur}`, 'Réponse privée au dirigeant qui a donné le devoir (le dirigeant responsable la voit aussi)', Lock],
                ['dirigeant', 'À un autre dirigeant', 'Réponse privée au dirigeant de votre choix (le dirigeant responsable la voit aussi)', Lock],
                ['tous', 'À tous les dirigeants', 'Chaque dirigeant peut écouter et corriger', Users]
              ].filter(([v]) => v !== 'dirigeant' || autres.length > 0).map(([v, l, aide, Icon]) => (
                <label key={v} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${destinataire === v ? 'bg-coral-500/10 border-coral-500/50' : 'border-navy-700 hover:border-navy-500'}`}>
                  <input type="radio" name="destinataire" className="mt-1" checked={destinataire === v} onChange={() => setDestinataire(v)} />
                  <span className="flex-1">
                    <span className="text-sm font-semibold text-cream-50 flex items-center gap-1.5"><Icon size={13} className="text-cream-400" /> {l}</span>
                    <span className="block text-xs text-cream-400">{aide}</span>
                    {v === 'dirigeant' && destinataire === 'dirigeant' && (
                      <select className="input mt-2" value={destinataireUser} onChange={(e) => setDestinataireUser(e.target.value)} required>
                        <option value="">— Choisir le dirigeant —</option>
                        {autres.map((x) => <option key={x._id} value={x._id}>{x.nom}</option>)}
                      </select>
                    )}
                  </span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Un mot pour le dirigeant (facultatif)</label>
            <input className="input" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ex. J'ai encore du mal sur la dernière phrase" />
          </div>
          <ProgressUpload value={progres} />
          <div className="flex gap-3">
            {s && <button type="button" onClick={() => setFormulaire(false)} className="btn-secondary flex-1 justify-center">Annuler</button>}
            <button type="submit" disabled={!fichier || progres !== null} className="btn-primary flex-1 justify-center"><Send size={16} /> Envoyer</button>
          </div>
        </form>
      )}

      {d.statut === 'Clôturé' && !s && (
        <div className="card text-cream-400">Ce devoir est clôturé. Il n'est plus possible de rendre un audio.</div>
      )}
    </div>
  );
}

/* ---------- Vue dirigeant : écouter et corriger ---------- */
function Corrections({ d, onMaj }) {
  const [onglet, setOnglet] = useState('À corriger');
  const [choristes, setChoristes] = useState([]);
  const [depot, setDepot] = useState(null);

  useEffect(() => { choristeService.getAll({ actif: true }).then(({ data }) => setChoristes(data)); }, []);

  const soumissions = d.soumissions || [];
  const prives = d.rendusPrives || [];
  const concernes = useMemo(() => {
    if (d.cible === 'Individuel') return d.choristes || [];
    const cibles = d.pupitres?.length ? d.pupitres : ['Tous'];
    return choristes.filter((c) => {
      if (cibles.includes('Tous')) return true;
      const sections = sectionsDe(c);
      return (sections.includes('Instrumentale') && cibles.includes('Instruments'))
        || (sections.includes('Voix') && cibles.includes(c.pupitre));
    });
  }, [choristes, d]);
  const nonRendus = concernes.filter((c) => !soumissions.some((s) => s.choriste?._id === c._id) && !prives.includes(c._id));

  const onglets = [
    ['À corriger', soumissions.filter((s) => s.statut === 'À corriger')],
    ['À reprendre', soumissions.filter((s) => s.statut === 'À reprendre')],
    ['Validé', soumissions.filter((s) => s.statut === 'Validé')],
    ['Non rendus', nonRendus]
  ];
  const liste = onglets.find(([k]) => k === onglet)[1];
  const rendus = soumissions.length + prives.length;
  const taux = concernes.length ? Math.round((rendus / concernes.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <p className="stat-label">Participation</p>
            <p className="stat-value">{rendus}<span className="text-lg text-cream-400"> / {concernes.length}</span></p>
            {prives.length > 0 && (
              <p className="text-xs text-cream-400 mt-1 flex items-center gap-1.5"><Lock size={11} /> dont {prives.length} adressé{prives.length > 1 ? 's' : ''} en privé à un autre dirigeant</p>
            )}
          </div>
          <div className="flex-1 max-w-sm">
            <div className="flex justify-between text-xs text-cream-400 mb-1.5"><span>Audios rendus</span><span>{taux}%</span></div>
            <div className="progress h-2"><div className="progress-bar" style={{ width: `${taux}%` }} /></div>
          </div>
          <button onClick={() => setDepot({ choriste: '', fichier: null })} className="btn-secondary"><Upload size={16} /> Déposer pour un choriste</button>
        </div>
      </div>

      <div className="tabs">
        {onglets.map(([k, l]) => (
          <button key={k} onClick={() => setOnglet(k)} className={`tab ${onglet === k ? 'tab-active' : ''}`}>
            {k === 'Validé' ? 'Validés' : k} <span className="ml-1 text-xs text-navy-400">{l.length}</span>
          </button>
        ))}
      </div>

      {liste.length === 0 ? (
        <p className="text-center text-cream-400 py-10">{onglet === 'Non rendus' ? 'Tout le monde a rendu son audio.' : 'Aucun audio dans cette catégorie.'}</p>
      ) : onglet === 'Non rendus' ? (
        <div className="card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {liste.map((c) => (
            <div key={c._id} className="surface p-3 flex items-center gap-3">
              <div className="avatar w-8 h-8 text-xs">{initiale(c.nom)}</div>
              <p className="text-sm font-semibold text-cream-50 flex-1 truncate">{nomComplet(c)}</p>
              <span className={pupitreTag[c.pupitre] || 'tag-sky'}>{c.pupitre || c.instrument || 'Instr.'}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {liste.map((s) => <SoumissionCarte key={s._id} s={s} devoirId={d._id} onMaj={onMaj} />)}
        </div>
      )}

      {depot && (
        <DepotPourChoriste d={d} choristes={concernes} onClose={() => setDepot(null)} onFait={() => { setDepot(null); onMaj(); }} />
      )}
    </div>
  );
}

function SoumissionCarte({ s, devoirId, onMaj }) {
  const [commentaire, setCommentaire] = useState(s.correction?.commentaire || '');
  const [note, setNote] = useState(s.correction?.note ?? '');
  const [envoi, setEnvoi] = useState(false);

  const corriger = async (statut) => {
    setEnvoi(true);
    try {
      await devoirService.corriger(devoirId, s._id, { statut, commentaire, note });
      toast.success(statut === 'Validé' ? 'Audio validé' : 'Le choriste devra renvoyer une version');
      onMaj();
    } catch (err) { toast.error(err.response?.data?.message || 'Correction impossible'); }
    finally { setEnvoi(false); }
  };
  const supprimer = async () => {
    if (!confirm('Supprimer cet audio ?')) return;
    await devoirService.supprimerSoumission(devoirId, s._id);
    onMaj();
  };

  return (
    <div className="card">
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="lg:w-[46%] space-y-3">
          <div className="flex items-center gap-3">
            <div className="avatar w-10 h-10">{initiale(s.choriste?.nom)}</div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-cream-50 truncate">{nomComplet(s.choriste)}</p>
              <p className="text-xs text-cream-400">{depuis(s.updatedAt)}{s.versions > 1 && ` · version ${s.versions}`}{s.taille ? ` · ${tailleFichier(s.taille)}` : ''}</p>
            </div>
            {s.choriste?.pupitre && <span className={pupitreTag[s.choriste.pupitre]}>{s.choriste.pupitre}</span>}
          </div>
          {s.destinataire?.mode && s.destinataire.mode !== 'tous' && (
            <p className="text-xs text-coral-300 flex items-center gap-1.5"><Lock size={12} /> Réponse privée : seuls son destinataire et le dirigeant responsable peuvent l'écouter</p>
          )}
          <audio controls preload="none" src={s.audioUrl} className="audio" />
          {s.message && <p className="text-sm text-cream-300 italic">« {s.message} »</p>}
        </div>
        <div className="flex-1 space-y-3 lg:border-l lg:border-navy-700/50 lg:pl-6">
          <div className="grid grid-cols-[1fr_90px] gap-3">
            <div>
              <label className="label">Commentaire</label>
              <textarea className="input" rows="2" value={commentaire} onChange={(e) => setCommentaire(e.target.value)} placeholder="Ex. Justesse correcte, attention au rythme mesure 12." />
            </div>
            <div>
              <label className="label">Note /10</label>
              <input type="number" min="0" max="10" step="0.5" className="input" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button disabled={envoi} onClick={() => corriger('Validé')} className="btn-primary btn-sm"><Check size={14} /> Valider</button>
            <button disabled={envoi} onClick={() => corriger('À reprendre')} className="btn-secondary btn-sm"><RotateCcw size={14} /> À reprendre</button>
            <button onClick={supprimer} className="icon-btn-danger ml-auto" title="Supprimer"><Trash2 size={16} /></button>
          </div>
          {s.correction?.corrigeLe && <p className="text-xs text-cream-400">Corrigé par {s.correction.corrigePar?.nom} · {depuis(s.correction.corrigeLe)}</p>}
        </div>
      </div>
    </div>
  );
}

function DepotPourChoriste({ d, choristes, onClose, onFait }) {
  const [choriste, setChoriste] = useState('');
  const [fichier, setFichier] = useState(null);
  const [progres, setProgres] = useState(null);

  const envoyer = async (e) => {
    e.preventDefault();
    if (!fichier) return toast.error('Choisissez un fichier audio');
    const fd = new FormData();
    fd.append('file', fichier);
    fd.append('choriste', choriste);
    setProgres(0);
    try {
      await devoirService.soumettre(d._id, fd, (p) => setProgres(Math.round((p.loaded / (p.total || 1)) * 100)));
      toast.success('Audio ajouté');
      onFait();
    } catch (err) { toast.error(err.response?.data?.message || 'Envoi impossible'); }
    finally { setProgres(null); }
  };

  return (
    <Modal title="Déposer l'audio d'un choriste" onClose={onClose}>
      <form onSubmit={envoyer} className="p-6 space-y-5">
        <p className="text-sm text-cream-300">Pratique lorsqu'un choriste vous a envoyé son audio par WhatsApp ou sur une clé.</p>
        <div>
          <label className="label">Choriste *</label>
          <select className="input" required value={choriste} onChange={(e) => setChoriste(e.target.value)}>
            <option value="">— Choisir —</option>
            {choristes.map((c) => <option key={c._id} value={c._id}>{nomComplet(c)}{c.pupitre ? ` (${c.pupitre})` : ''}</option>)}
          </select>
        </div>
        <FileDrop accept="audio/*" file={fichier} onFile={setFichier} label="Choisir le fichier audio" hint="MP3, M4A, OGG, note vocale WhatsApp…" />
        <ProgressUpload value={progres} />
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Annuler</button>
          <button type="submit" disabled={progres !== null} className="btn-primary flex-1 justify-center">Ajouter</button>
        </div>
      </form>
    </Modal>
  );
}
