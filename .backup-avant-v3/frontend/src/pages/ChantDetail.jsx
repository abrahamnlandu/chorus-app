import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2, Music, Music2, Clock, FileText, Upload, Download, Headphones, Eye, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { chantService } from '../services/chantService';
import { audioService } from '../services/audioService';
import { useAuth } from '../context/AuthContext';
import { isAdmin, peutGererRepertoire } from '../utils/roles';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import { FileDrop, ProgressUpload } from '../components/ui';
import { typeTag, tailleFichier } from '../theme';

const PUPITRES_PDF = ['Tous', 'Soprano', 'Alto', 'Tenor', 'Basse', 'Instruments'];

export default function ChantDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const gestion = peutGererRepertoire(user);
  const [c, setC] = useState(null);
  const [audios, setAudios] = useState([]);
  const [ajout, setAjout] = useState(null);
  const [apercu, setApercu] = useState(null);

  const charger = () => chantService.getOne(id).then(({ data }) => setC(data));
  useEffect(() => {
    charger();
    audioService.getAll({ chantId: id }).then(({ data }) => setAudios(data)).catch(() => {});
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDelete = async () => {
    if (!confirm('Supprimer ce cantique et ses partitions ?')) return;
    await chantService.remove(id);
    toast.success('Cantique supprimé');
    navigate('/chants');
  };

  const supprimerPartition = async (p) => {
    if (!confirm(`Supprimer la partition « ${p.titre} » ?`)) return;
    try { const { data } = await chantService.supprimerPartition(id, p._id); setC(data); toast.success('Partition supprimée'); }
    catch (err) { toast.error(err.response?.data?.message || 'Suppression impossible'); }
  };

  if (!c) return <Loader />;

  return (
    <div className="space-y-6">
      <Link to="/chants" className="back-link"><ArrowLeft size={16} /> Retour au répertoire</Link>

      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="tile-coral w-14 h-14"><Music size={26} /></div>
            <div>
              {c.numero && <p className="eyebrow mb-1">Cantique n° {c.numero}</p>}
              <h1 className="page-title">{c.titre}</h1>
              {(c.compositeur || c.auteur) && <p className="page-subtitle">{[c.compositeur && `Musique : ${c.compositeur}`, c.auteur && `Paroles : ${c.auteur}`].filter(Boolean).join(' · ')}</p>}
              <div className="flex flex-wrap gap-2 mt-3">
                <span className="tag-coral">{c.categorie}</span>
                {c.tonalite && <span className="tag-muted"><Music2 size={12} /> {c.tonalite}</span>}
                {c.langue && <span className="tag-muted">{c.langue}</span>}
                <span className="tag-muted">{c.difficultes}</span>
                {c.duree && <span className="tag-muted"><Clock size={12} /> {c.duree} min</span>}
              </div>
            </div>
          </div>
          {gestion && (
            <div className="flex gap-2">
              <Link to={`/chants/${id}/modifier`} className="btn-secondary"><Edit size={16} /> Modifier</Link>
              {isAdmin(user) && <button onClick={handleDelete} className="btn-danger" aria-label="Supprimer"><Trash2 size={16} /></button>}
            </div>
          )}
        </div>

        <div className="mt-6 pt-6 divider">
          <div className="flex justify-between text-sm text-cream-300 mb-2">
            <span>Niveau de maîtrise par la chorale</span>
            <span className="font-semibold text-cream-50">{c.maitrise}%</span>
          </div>
          <div className="progress h-2"><div className="progress-bar" style={{ width: `${c.maitrise}%` }} /></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Partitions */}
        <div className="card">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="tile-sage w-9 h-9"><FileText size={16} /></div>
              <h2 className="section-title">Partitions</h2>
            </div>
            {gestion && <button onClick={() => setAjout({ titre: '', pupitre: 'Tous', fichier: null })} className="btn-secondary btn-sm"><Upload size={14} /> Ajouter un PDF</button>}
          </div>
          {c.partitions?.length ? (
            <ul className="space-y-2">
              {c.partitions.map((p) => (
                <li key={p._id} className="surface p-3 flex items-center gap-3">
                  <div className="w-10 h-12 rounded-md bg-rose-400/10 border border-rose-400/25 flex items-center justify-center text-[10px] font-bold text-rose-300 shrink-0">PDF</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-cream-50 truncate">{p.titre}</p>
                    <p className="text-xs text-cream-400">{p.pupitre === 'Tous' ? 'Toutes les voix' : p.pupitre}{p.taille ? ` · ${tailleFichier(p.taille)}` : ''}</p>
                  </div>
                  <button onClick={() => setApercu(p)} className="icon-btn" title="Aperçu"><Eye size={16} /></button>
                  <a href={p.url} download={p.filename || `${p.titre}.pdf`} className="icon-btn" title="Télécharger"><Download size={16} /></a>
                  {gestion && <button onClick={() => supprimerPartition(p)} className="icon-btn-danger" title="Supprimer"><Trash2 size={16} /></button>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-cream-400">Aucune partition PDF pour ce cantique{gestion ? '. Ajoutez-en une pour toutes les voix ou par pupitre.' : '.'}</p>
          )}
        </div>

        {/* Audios */}
        <div className="card">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="tile-sky w-9 h-9"><Headphones size={16} /></div>
              <h2 className="section-title">Enregistrements</h2>
            </div>
            {gestion && <Link to="/audio" className="btn-secondary btn-sm"><Upload size={14} /> Ajouter</Link>}
          </div>
          {audios.length ? (
            <ul className="space-y-4">
              {audios.map((a) => (
                <li key={a._id}>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <p className="text-sm font-semibold text-cream-50 truncate">{a.titre}</p>
                    <div className="flex gap-1.5 shrink-0">
                      <span className={typeTag[a.type] || 'tag-muted'}>{a.type}</span>
                      {a.pupitreCible !== 'Tous' && <span className="tag-muted">{a.pupitreCible}</span>}
                    </div>
                  </div>
                  <audio controls preload="none" src={a.url} className="audio" />
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-cream-400">Aucun enregistrement de la chorale pour ce cantique.</p>}
        </div>
      </div>

      {c.paroles && (
        <div className="card">
          <h2 className="section-title mb-4">Paroles</h2>
          <pre className="whitespace-pre-wrap font-sans text-cream-200 leading-relaxed text-[15px]">{c.paroles}</pre>
        </div>
      )}

      {ajout && <AjoutPartition chantId={id} initial={ajout} onClose={() => setAjout(null)} onFait={(data) => { setC(data); setAjout(null); }} />}

      {apercu && (
        <div className="fixed inset-0 z-50 flex flex-col bg-navy-950/95 backdrop-blur-sm animate-fade">
          <div className="h-14 px-4 flex items-center gap-3 border-b border-navy-700">
            <FileText size={18} className="text-coral-400" />
            <p className="font-semibold text-cream-50 truncate flex-1">{c.titre} : {apercu.titre}</p>
            <a href={apercu.url} download className="btn-secondary btn-sm"><Download size={14} /> Télécharger</a>
            <button onClick={() => setApercu(null)} className="icon-btn" aria-label="Fermer"><X size={20} /></button>
          </div>
          <iframe title={apercu.titre} src={apercu.url} className="flex-1 w-full bg-white" />
        </div>
      )}
    </div>
  );
}

function AjoutPartition({ chantId, initial, onClose, onFait }) {
  const [f, setF] = useState(initial);
  const [progres, setProgres] = useState(null);

  const envoyer = async (e) => {
    e.preventDefault();
    if (!f.fichier) return toast.error('Choisissez un fichier PDF');
    const fd = new FormData();
    fd.append('file', f.fichier);
    fd.append('titre', f.titre);
    fd.append('pupitre', f.pupitre);
    setProgres(0);
    try {
      const { data } = await chantService.ajouterPartition(chantId, fd, (p) => setProgres(Math.round((p.loaded / (p.total || 1)) * 100)));
      toast.success('Partition ajoutée');
      onFait(data);
    } catch (err) { toast.error(err.response?.data?.message || 'Envoi impossible (PDF de 30 Mo maximum)'); }
    finally { setProgres(null); }
  };

  return (
    <Modal title="Ajouter une partition" onClose={onClose}>
      <form onSubmit={envoyer} className="p-6 space-y-5">
        <FileDrop accept="application/pdf,.pdf" file={f.fichier} onFile={(fichier) => setF({ ...f, fichier, titre: f.titre || fichier.name.replace(/\.pdf$/i, '') })} label="Choisir le fichier PDF" hint="30 Mo maximum" />
        <div>
          <label className="label">Intitulé</label>
          <input className="input" value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} placeholder="Ex. Partition complète" />
        </div>
        <div>
          <label className="label">Pour</label>
          <div className="flex flex-wrap gap-2">
            {PUPITRES_PDF.map((p) => (
              <button type="button" key={p} onClick={() => setF({ ...f, pupitre: p })}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${f.pupitre === p ? 'bg-coral-500/15 border-coral-500/50 text-coral-200' : 'border-navy-700 text-cream-300 hover:border-navy-500'}`}>
                {p === 'Tous' ? 'Toutes les voix' : p}
              </button>
            ))}
          </div>
        </div>
        <ProgressUpload value={progres} />
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Annuler</button>
          <button type="submit" disabled={progres !== null} className="btn-primary flex-1 justify-center"><Upload size={16} /> Ajouter</button>
        </div>
      </form>
    </Modal>
  );
}
