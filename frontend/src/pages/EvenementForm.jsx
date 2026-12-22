import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { evenementService } from '../services/evenementService';
import toast from 'react-hot-toast';

export default function EvenementForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    titre: '', type: 'Culte', date: new Date().toISOString().slice(0, 10),
    heureDebut: '', heureFin: '', lieu: '', description: '', section: 'Toute la chorale'
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (id) evenementService.getOne(id).then(({ data }) => setForm({ ...data, date: data.date.slice(0, 10) }));
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (id) {
        await evenementService.update(id, form);
        toast.success('Événement mis à jour');
      } else {
        await evenementService.create(form);
        toast.success('Événement créé');
      }
      navigate('/evenements');
    } catch (err) {
      toast.error('Erreur');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <button onClick={() => navigate(-1)} className="back-link">
        <ArrowLeft size={16} /> Retour
      </button>
      <div>
        <h1 className="page-title">{id ? 'Modifier l\'événement' : 'Nouvel événement'}</h1>
      </div>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Titre *</label>
              <input className="input" value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} required placeholder="Ex: Culte du dimanche" />
            </div>
            <div>
              <label className="label">Type</label>
              <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option>Culte</option>
                <option>Répétition</option>
                <option>Répétition générale</option>
                <option>Concert</option>
                <option>Autre</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Pour qui ?</label>
            <select className="input" value={form.section || 'Toute la chorale'} onChange={(e) => setForm({ ...form, section: e.target.value })}>
              <option value="Toute la chorale">Les deux chorales</option>
              <option value="Voix">Chorale voix</option>
              <option value="Instrumentale">Chorale instrumentale</option>
            </select>
            <p className="hint">Les membres d'une seule chorale ne voient que ce qui les concerne.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">Date *</label>
              <input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            </div>
            <div>
              <label className="label">Heure début</label>
              <input type="time" className="input" value={form.heureDebut} onChange={(e) => setForm({ ...form, heureDebut: e.target.value })} />
            </div>
            <div>
              <label className="label">Heure fin</label>
              <input type="time" className="input" value={form.heureFin} onChange={(e) => setForm({ ...form, heureFin: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Lieu</label>
            <input className="input" value={form.lieu} onChange={(e) => setForm({ ...form, lieu: e.target.value })} placeholder="Ex: Église centrale" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input" rows="4" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1 justify-center">Annuler</button>
          <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
            {loading ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </div>
  );
}