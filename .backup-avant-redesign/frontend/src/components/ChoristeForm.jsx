import { useState } from 'react';
import { X } from 'lucide-react';
import { choristeService } from '../services/choristeService';
import toast from 'react-hot-toast';

export default function ChoristeForm({ choriste, onClose, onSaved }) {
  const [form, setForm] = useState({
    genre: choriste?.genre || 'Frère',
    nom: choriste?.nom || '',
    prenom: choriste?.prenom || '',
    pupitre: choriste?.pupitre || 'Soprano',
    telephone: choriste?.telephone || '',
    email: choriste?.email || '',
    adresse: choriste?.adresse || '',
    dateNaissance: choriste?.dateNaissance?.slice(0, 10) || '',
    actif: choriste?.actif ?? true,
    notes: choriste?.notes || ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (choriste) {
        await choristeService.update(choriste._id, form);
        toast.success('Choriste mis à jour');
      } else {
        await choristeService.create(form);
        toast.success('Choriste ajouté');
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex items-center justify-between sticky top-0 bg-white">
          <h2 className="text-lg font-semibold">{choriste ? 'Modifier le choriste' : 'Nouveau choriste'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Genre</label>
              <select className="input" value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value })}>
                <option>Frère</option>
                <option>Sœur</option>
              </select>
            </div>
            <div>
              <label className="label">Pupitre *</label>
              <select className="input" value={form.pupitre} onChange={(e) => setForm({ ...form, pupitre: e.target.value })} required>
                <option>Soprano</option>
                <option>Alto</option>
                <option>Tenor</option>
                <option>Basse</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Nom *</label>
              <input className="input" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required />
            </div>
            <div>
              <label className="label">Prénom</label>
              <input className="input" value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Téléphone</label>
              <input className="input" value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Date de naissance</label>
              <input type="date" className="input" value={form.dateNaissance} onChange={(e) => setForm({ ...form, dateNaissance: e.target.value })} />
            </div>
            <div>
              <label className="label">Statut</label>
              <select className="input" value={form.actif ? 'true' : 'false'} onChange={(e) => setForm({ ...form, actif: e.target.value === 'true' })}>
                <option value="true">Actif</option>
                <option value="false">Inactif</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Adresse</label>
            <input className="input" value={form.adresse} onChange={(e) => setForm({ ...form, adresse: e.target.value })} />
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="input" rows="3" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Annuler</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
              {loading ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}