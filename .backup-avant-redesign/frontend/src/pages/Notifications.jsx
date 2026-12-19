import { useEffect, useState } from 'react';
import { Bell, Send, Plus, Trash2, Check } from 'lucide-react';
import { notificationService } from '../services/notificationService';
import { choristeService } from '../services/choristeService';
import toast from 'react-hot-toast';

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

  const typeColors = {
    Convocation: 'bg-purple-100 text-purple-800',
    Rappel: 'bg-amber-100 text-amber-800',
    Annonce: 'bg-blue-100 text-blue-800',
    Urgent: 'bg-red-100 text-red-800',
    Info: 'bg-gray-100 text-gray-800'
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-500">Envoyez des messages à vos choristes</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={16} /> Nouvelle notification
        </button>
      </div>

      {notifs.length === 0 ? (
        <div className="card text-center py-16">
          <Bell className="mx-auto text-gray-300 mb-4" size={48} />
          <h3 className="text-lg font-semibold mb-1">Aucune notification</h3>
          <p className="text-gray-500">Créez votre première notification</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifs.map((n) => (
            <div key={n._id} className="card">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`badge ${typeColors[n.type]}`}>{n.type}</span>
                    {n.envoyee && <span className="badge bg-emerald-100 text-emerald-700">✅ Envoyée</span>}
                  </div>
                  <h3 className="font-semibold text-gray-900">{n.titre}</h3>
                  <p className="text-sm text-gray-600 mt-1 whitespace-pre-line">{n.message}</p>
                  <p className="text-xs text-gray-400 mt-2">
                    {n.destinataires.length} destinataire(s) • {new Date(n.createdAt).toLocaleDateString('fr-FR')}
                    {n.dateEnvoi && ` • Envoyée le ${new Date(n.dateEnvoi).toLocaleString('fr-FR')}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  {!n.envoyee && (
                    <button onClick={() => handleSend(n._id)} className="btn-primary text-sm">
                      <Send size={14} /> Envoyer
                    </button>
                  )}
                  <button onClick={() => handleDelete(n._id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-lg font-semibold">Nouvelle notification</h2>
              <button onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-100 rounded-lg">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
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
                <p className="text-xs text-gray-500 mb-2">Laissez vide pour envoyer à tous les choristes actifs</p>
                <div className="max-h-40 overflow-y-auto border rounded-lg p-2 space-y-1">
                  {choristes.map((c) => (
                    <label key={c._id} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.destinataires.includes(c._id)}
                        onChange={() => toggleDest(c._id)}
                        className="rounded"
                      />
                      <span className="text-sm">{c.genre} {c.nom}</span>
                      {c.email && <span className="text-xs text-gray-400">({c.email})</span>}
                      {!c.email && <span className="text-xs text-red-400">(sans email)</span>}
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
      )}
    </div>
  );
}