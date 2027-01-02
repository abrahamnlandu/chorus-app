import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2, Music, Music2, Clock, FileText, Upload, Download, Headphones, X, ListMusic } from 'lucide-react';
import toast from 'react-hot-toast';
import { chantService } from '../services/chantService';
import { audioService } from '../services/audioService';
import { useAuth } from '../context/AuthContext';
import { peut } from '../utils/roles';
import { recueilService } from '../services/recueilService';
import PartitionForm, { PartitionLigne } from '../components/PartitionForm';
import Loader from '../components/Loader';
import { typeTag, formatDate } from '../theme';
import { Calque } from '../components/Modal';

export default function ChantDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const gestion = peut(user, 'repertoire.gerer');       // modifier le cantique
  const suppression = peut(user, 'repertoire.supprimer');
  const classement = peut(user, 'partitions.gerer');    // classer les partitions
  const gestionAudio = peut(user, 'audio.gerer');
  const [recueils, setRecueils] = useState([]);
  const [c, setC] = useState(null);
  const [audios, setAudios] = useState([]);
  const [ajout, setAjout] = useState(null);
  const [apercu, setApercu] = useState(null);

  const charger = () => chantService.getOne(id).then(({ data }) => setC(data));
  useEffect(() => {
    charger();
    audioService.getAll({ chantId: id }).then(({ data }) => setAudios(data)).catch(() => {});
    if (classement) recueilService.getAll().then(({ data }) => setRecueils(data)).catch(() => {});
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDelete = async () => {
    if (!confirm('Supprimer ce cantique et ses partitions ?')) return;
    await chantService.remove(id);
    toast.success('Cantique supprimé');
    navigate('/chants');
  };

  const supprimerPartition = async (p) => {
    if (!confirm(`Supprimer la partition « ${p.titre} » ?`)) return;
    try { const { data } = await chantService.supprimerPartition(id, p._id); setC((x) => ({ ...data, historique: x?.historique })); toast.success('Partition supprimée'); }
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
          {(gestion || suppression) && (
            <div className="flex gap-2">
              {gestion && <Link to={`/chants/${id}/modifier`} className="btn-secondary"><Edit size={16} /> Modifier</Link>}
              {suppression && <button onClick={handleDelete} className="btn-danger" aria-label="Supprimer"><Trash2 size={16} /></button>}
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
            {classement && <button onClick={() => setAjout({})} className="btn-secondary btn-sm"><Upload size={14} /> Classer une partition</button>}
          </div>
          {c.partitions?.length ? (
            <ul className="space-y-2">
              {c.partitions.map((p) => (
                <PartitionLigne key={p._id} p={p} gestion={classement} onApercu={setApercu}
                  onModifier={(x) => setAjout({ partition: x })} onSupprimer={supprimerPartition} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-cream-400">
              Aucune partition classée pour ce cantique{classement ? '. Indiquez son format (recueil Hymne, recueil agrafé, farde étui, partition libre) et où elle est rangée.' : '.'}
            </p>
          )}
        </div>

        {/* Audios */}
        <div className="card">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="tile-sky w-9 h-9"><Headphones size={16} /></div>
              <h2 className="section-title">Enregistrements</h2>
            </div>
            {gestionAudio && <Link to="/audio" className="btn-secondary btn-sm"><Upload size={14} /> Ajouter</Link>}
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

      {/* Quand la chorale l'a chanté (listes publiées après les séances) */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <div className="tile-gold w-9 h-9"><ListMusic size={16} /></div>
          <h2 className="section-title">Chanté ou joué par la chorale</h2>
          {c.historique?.total > 0 && <span className="ml-auto text-sm text-cream-300">{c.historique.total} fois</span>}
        </div>
        {c.historique?.seances?.length ? (
          <ul className="divide-y divide-navy-800">
            {c.historique.seances.map((s) => (
              <li key={s._id} className="py-2 flex flex-wrap items-center gap-2 text-sm">
                <span className={typeTag[s.type] || 'tag-muted'}>{s.type}</span>
                <span className="text-cream-100 capitalize">{formatDate(s.date, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</span>
                {s.section === 'Instrumentale' && <span className="tag-sky">Joué · instrumentale</span>}
                {s.dirigePar && <span className="text-cream-400">· dirigé par {s.dirigePar}</span>}
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-cream-400">Pas encore noté dans les <Link to="/cantiques-chantes" className="text-coral-300 hover:underline">cantiques chantés ou joués</Link>.</p>}
      </div>

      {c.paroles && (
        <div className="card">
          <h2 className="section-title mb-4">Paroles</h2>
          <pre className="whitespace-pre-wrap font-sans text-cream-200 leading-relaxed text-[15px]">{c.paroles}</pre>
        </div>
      )}

      {ajout && (
        <PartitionForm chantId={id} chantTitre={c.titre} partition={ajout.partition} recueils={recueils}
          onClose={() => setAjout(null)} onFait={(data) => { setC((x) => ({ ...data, historique: x?.historique })); setAjout(null); }} />
      )}

      {apercu && (
        <Calque>
        <div className="fixed inset-0 z-50 flex flex-col bg-navy-950/95 backdrop-blur-sm animate-fade">
          <div className="h-14 px-4 flex items-center gap-3 border-b border-navy-700">
            <FileText size={18} className="text-coral-400" />
            <p className="font-semibold text-cream-50 truncate flex-1">{c.titre} : {apercu.titre}</p>
            <a href={apercu.url} download className="btn-secondary btn-sm"><Download size={14} /> Télécharger</a>
            <button onClick={() => setApercu(null)} className="icon-btn" aria-label="Fermer"><X size={20} /></button>
          </div>
          <iframe title={apercu.titre} src={apercu.url} className="flex-1 w-full bg-white" />
        </div>
        </Calque>
      )}
    </div>
  );
}
