import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { chantService } from '../services/chantService';
import toast from 'react-hot-toast';

export default function ChantForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    titre: '', compositeur: '', auteur: '', tonalite: '',
    categorie: 'Autre', paroles: '', duree: '', difficultes: 'Moyen', maitrise: 0, actif: true
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (id) {
      chantService.getOne(id).then(({ data }) => setForm(data));
    }
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (id) {
        await chantService.update(id, form);
        toast.success('Chant mis à jour');
      } else {
        await chantService.create(form);
        toast.success('Chant ajouté');
      }
      navigate('/chants');
    } catch (err) {
      toast.error('Erreur');
    } finally {
      setLoading(false);
    }
  };

  const categories = ['Entrée', 'Offertoire', 'Communion', 'Sortie', 'Louange', 'Adoration', 'Autre'];

  return (
    <div className="space-y-6">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900">
        <ArrowLeft size={18} /> Retour
      </button>
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{id ? 'Modifier le chant' : 'Nouveau chant'}</h1>
      </div>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Titre *</label>
              <input className="input" value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} required />
            </div>
            <div>
              <label className="label">Compositeur</label>
              <input className="input" value={form.compositeur} onChange={(e) => setForm({ ...form, compositeur: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">Auteur</label>
              <input className="input" value={form.auteur} onChange={(e) => setForm({ ...form, auteur: e.target.value })} />
            </div>
            <div>
              <label className="label">Tonalité</label>
              <input className="input" placeholder="Ex: Do majeur, Sol" value={form.tonalite} onChange={(e) => setForm({ ...form, tonalite: e.target.value })} />
            </div>
            <div>
              <label className="label">Durée (min)</label>
              <input type="number" className="input" value={form.duree} onChange={(e) => setForm({ ...form, duree: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">Catégorie</label>
              <select className="input" value={form.categorie} onChange={(e) => setForm({ ...form, categorie: e.target.value })}>
                {categories.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Difficulté</label>
              <select className="input" value={form.difficultes} onChange={(e) => setForm({ ...form, difficultes: e.target.value })}>
                <option>Facile</option>
                <option>Moyen</option>
                <option>Difficile</option>
              </select>
            </div>
            <div>
              <label className="label">Maîtrise ({form.maitrise}%)</label>
              <input type="range" min="0" max="100" value={form.maitrise} onChange={(e) => setForm({ ...form, maitrise: Number(e.target.value) })} className="w-full" />
            </div>
          </div>
        </div>
        <div className="card">
          <label className="label">Paroles</label>
          <textarea className="input font-mono text-sm" rows="12" value={form.paroles} onChange={(e) => setForm({ ...form, paroles: e.target.value })} placeholder="Coller les paroles ici..." />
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