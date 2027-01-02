import { useEffect, useState } from 'react';
import { Bell, Send, Plus, Trash2, Check } from 'lucide-react';
import { notificationService } from '../services/notificationService';
import { choristeService } from '../services/choristeService';
import { typeTag, nomComplet } from '../theme';
import toast from 'react-hot-toast';
import { Calque } from '../components/Modal';

export default function Notifications() {
  const [notifs, setNotifs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [choristes, setChoristes] = useState([]);
  const [form, setForm] = useState({
    titre: '', message: '', type: 'Annonce',
    destinataires: [], sendNow: true
  });

  const load = () => notificationService.getAll().then(({ data }) => setNotifs(data));
  useEffect(() => {
    load();
    choristeService.getAll({ actif: true }).then(({ data }) => setChoristes(data));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { sendNow, ...data } = form;
      const { data: created } = await notificationService.create({
        ...data,
        destinataires: data.destinataires.length ? data.destinataires : choristes.map((c) => c._id)
      });
      if (sendNow) {
        await notificationService.send(created._id);
        toast.success('Notification envoyée 📧');
      } else {
        toast.success('Notification créée (brouillon)');
      }
      setShowForm(false);
      setForm({ titre: '', message: '', type: 'Annonce', destinataires: [], sendNow: true });
      load();
    } catch (err) {
      toast.error('Erreur');
    }
  };

  const handleSend = async (id) => {
    try {
      const { data } = await notificationService.send(id);
      toast.success(data.message);
      load();
    } catch { toast.error('Erreur envoi'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Supprimer cette notification ?')) return;
    await notificationService.remove(id);
    load();
  };


  const toggleDest = (id) => {
    setForm((f) => ({
      ...f,
      destinataires: f.destinataires.includes(id)
        ? f.destinataires.filter((x) => x !== id)
        : [...f.destinataires, id]
    }));
  };

  return (
    <div className="space-y-8">
      <div className="page-header">
        <div>
          <p className="eyebrow mb-2">Communication</p>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">Envoyez des messages à vos choristes</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={16} /> Nouvelle notification
        </button>
      </div>

      {notifs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Bell size={28} /></div>
          <h3 className="section-title mb-1">Aucune notification</h3>
          <p className="page-subtitle">Créez votre première notification</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifs.map((n) => (
            <div key={n._id} className="card">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={typeTag[n.type] || 'tag-muted'}>{n.type}</span>
                    {n.envoyee && <span className="tag-sage"><Check size={12} /> Envoyée</span>}
                  </div>
                  <h3 className="font-semibold text-cream-50">{n.titre}</h3>
                  <p className="text-sm text-cream-300 mt-1 whitespace-pre-line">{n.message}</p>
                  <p className="text-xs text-navy-400 mt-2">
                    {n.destinataires.length} destinataire(s) • {new Date(n.createdAt).toLocaleDateString('fr-FR')}
                    {n.dateEnvoi && ` • Envoyée le ${new Date(n.dateEnvoi).toLocaleString('fr-FR')}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  {!n.envoyee && (
                    <button onClick={() => handleSend(n._id)} className="btn-primary btn-sm">
                      <Send size={14} /> Envoyer
                    </button>
                  )}
                  <button onClick={() => handleDelete(n._id)} className="icon-btn-danger">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <Calque>
        <div className="modal-backdrop">
          <div className="modal max-w-2xl">
            <div className="modal-header">
              <h2 className="modal-title">Nouvelle notification</h2>
              <button onClick={() => setShowForm(false)} className="icon-btn">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Type</label>
                  <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    <option>Annonce</option>
                    <option>Convocation</option>
                    <option>Rappel</option>
                    <option>Urgent</option>
                    <option>Info</option>
                  </select>
                </div>
                <div>
                  <label className="label">Titre *</label>
                  <input className="input" value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} required />
                </div>
              </div>
              <div>
                <label className="label">Message *</label>
                <textarea className="input" rows="5" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required placeholder="Bonjour à tous, ..." />
              </div>
              <div>
                <label className="label">Destinataires ({form.destinataires.length || 'tous'})</label>
                <p className="text-xs text-cream-400 mb-2">Laissez vide pour envoyer à tous les choristes actifs</p>
                <div className="max-h-40 overflow-y-auto border border-navy-700 rounded-xl p-2 space-y-1">
                  {choristes.map((c) => (
                    <label key={c._id} className="flex items-center gap-2 p-2 hover:bg-navy-800/70 rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.destinataires.includes(c._id)}
                        onChange={() => toggleDest(c._id)}
                        className="rounded"
                      />
                      <span className="text-sm">{nomComplet(c)}</span>
                      {c.email && <span className="text-xs text-navy-400">({c.email})</span>}
                      {!c.email && <span className="text-xs text-rose-300">(sans email)</span>}
                    </label>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.sendNow} onChange={(e) => setForm({ ...form, sendNow: e.target.checked })} />
                <span className="text-sm">Envoyer immédiatement</span>
              </label>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1 justify-center">Annuler</button>
                <button type="submit" className="btn-primary flex-1 justify-center"><Send size={16} /> {form.sendNow ? 'Créer et envoyer' : 'Créer brouillon'}</button>
              </div>
            </form>
          </div>
        </div>
        </Calque>
      )}
    </div>
  );
}