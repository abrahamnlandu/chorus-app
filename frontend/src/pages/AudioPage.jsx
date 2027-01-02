import { useEffect, useState } from 'react';
import { Headphones, Upload, Trash2, Play, Pause, Music } from 'lucide-react';
import { audioService } from '../services/audioService';
import { chantService } from '../services/chantService';
import { typeTag } from '../theme';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { peut } from '../utils/roles';
import { Calque } from '../components/Modal';

export default function AudioPage() {
  const { user } = useAuth();
  const gestion = peut(user, 'audio.gerer');
  const [audios, setAudios] = useState([]);
  const [chants, setChants] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [playing, setPlaying] = useState(null);
  const [audioEl, setAudioEl] = useState(null);
  const [form, setForm] = useState({
    titre: '', chantId: '', type: 'Répétition',
    pupitreCible: 'Tous', description: '', file: null
  });

  const load = () => audioService.getAll().then(({ data }) => setAudios(data));
  useEffect(() => {
    load();
    chantService.getAll().then(({ data }) => setChants(data));
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!form.file) return toast.error('Sélectionnez un fichier audio');
    const fd = new FormData();
    fd.append('file', form.file);
    fd.append('titre', form.titre || form.file.name);
    if (form.chantId) fd.append('chantId', form.chantId);
    fd.append('type', form.type);
    fd.append('pupitreCible', form.pupitreCible);
    fd.append('description', form.description);
    try {
      await audioService.upload(fd);
      toast.success('Audio uploadé 🎧');
      setShowForm(false);
      setForm({ titre: '', chantId: '', type: 'Répétition', pupitreCible: 'Tous', description: '', file: null });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur upload');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Supprimer cet audio ?')) return;
    await audioService.remove(id);
    toast.success('Audio supprimé');
    load();
  };

  const playAudio = (audio) => {
    if (audioEl) audioEl.pause();
    if (playing === audio._id) { setPlaying(null); setAudioEl(null); return; }
    const el = new Audio(audio.url);
    el.play();
    el.onended = () => { setPlaying(null); setAudioEl(null); };
    setAudioEl(el);
    setPlaying(audio._id);
  };


  return (
    <div className="space-y-8">
      <div className="page-header">
        <div>
          <p className="eyebrow mb-2">Musique</p>
          <h1 className="page-title">Bibliothèque audio</h1>
          <p className="page-subtitle">Répétitions et enregistrements</p>
        </div>
        {gestion && <button onClick={() => setShowForm(true)} className="btn-primary">
          <Upload size={16} /> Uploader un audio
        </button>}
      </div>

      {audios.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Headphones size={28} /></div>
          <h3 className="section-title mb-1">Aucun audio</h3>
          <p className="muted mb-6">Uploadez vos répétitions et enregistrements</p>
          {gestion && <button onClick={() => setShowForm(true)} className="btn-primary mx-auto">
            <Upload size={16} /> Uploader
          </button>}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {audios.map((a) => (
            <div key={a._id} className="card">
              <div className="flex items-start justify-between mb-3">
                <div className="tile-coral w-10 h-10">
                  <Headphones size={20} />
                </div>
                <span className={typeTag[a.type] || 'tag-muted'}>{a.type}</span>
              </div>
              <h3 className="font-semibold text-cream-50 mb-1">{a.titre}</h3>
              {a.chantId && <p className="text-sm text-coral-300 mb-1 flex items-center gap-1.5"><Music size={14} /> {a.chantId.titre}</p>}
              <div className="flex flex-wrap gap-1 mb-3 text-xs">
                <span className="tag-muted">{a.pupitreCible}</span>
                {a.taille && <span className="tag-muted">{(a.taille / 1024 / 1024).toFixed(1)} MB</span>}
              </div>
              {a.description && <p className="text-sm text-cream-300 mb-3">{a.description}</p>}
              <div className="flex gap-2">
                <button
                  onClick={() => playAudio(a)}
                  className={`btn-primary btn-sm flex-1 justify-center ${playing === a._id ? '!bg-sage-400 hover:!bg-sage-300' : ''}`}
                >
                  {playing === a._id ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Écouter</>}
                </button>
                {gestion && <button onClick={() => handleDelete(a._id)} className="btn-danger btn-sm">
                  <Trash2 size={14} />
                </button>}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <Calque>
        <div className="modal-backdrop">
          <div className="modal max-w-md">
            <div className="modal-header">
              <h2 className="modal-title">Uploader un audio</h2>
              <button onClick={() => setShowForm(false)} className="icon-btn">✕</button>
            </div>
            <form onSubmit={handleUpload} className="p-6 space-y-5">
              <div>
                <label className="label">Fichier audio *</label>
                <input
                  type="file"
                  accept="audio/*"
                  className="input"
                  onChange={(e) => setForm({ ...form, file: e.target.files[0] })}
                  required
                />
                <p className="text-xs text-cream-400 mt-1">MP3, WAV, M4A, OGG (max 50MB)</p>
              </div>
              <div>
                <label className="label">Titre *</label>
                <input className="input" value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} required />
              </div>
              <div>
                <label className="label">Chant lié</label>
                <select className="input" value={form.chantId} onChange={(e) => setForm({ ...form, chantId: e.target.value })}>
                  <option value="">— Aucun —</option>
                  {chants.map((c) => <option key={c._id} value={c._id}>{c.titre}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Type</label>
                  <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    <option>Répétition</option>
                    <option>Enregistrement</option>
                    <option>Accompagnement</option>
                    <option>Instrumental</option>
                    <option>Autre</option>
                  </select>
                </div>
                <div>
                  <label className="label">Pupitre</label>
                  <select className="input" value={form.pupitreCible} onChange={(e) => setForm({ ...form, pupitreCible: e.target.value })}>
                    <option>Tous</option>
                    <option>Soprano</option>
                    <option>Alto</option>
                    <option>Tenor</option>
                    <option>Basse</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Description</label>
                <textarea className="input" rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1 justify-center">Annuler</button>
                <button type="submit" className="btn-primary flex-1 justify-center"><Upload size={16} /> Uploader</button>
              </div>
            </form>
          </div>
        </div>
        </Calque>
      )}
    </div>
  );
}