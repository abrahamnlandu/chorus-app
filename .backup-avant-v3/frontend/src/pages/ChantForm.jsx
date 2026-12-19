import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { chantService } from '../services/chantService';
import toast from 'react-hot-toast';

export default function ChantForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    titre: '', numero: '', langue: '', compositeur: '', auteur: '', tonalite: '',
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
      // Les partitions PDF sont gérées depuis la fiche du cantique
      const { partitions, _id, ...data } = form; // eslint-disable-line no-unused-vars
      if (id) {
        await chantService.update(id, data);
        toast.success('Cantique mis à jour');
        navigate(`/chants/${id}`);
      } else {
        const { data: cree } = await chantService.create(data);
        toast.success('Cantique ajouté. Vous pouvez maintenant joindre ses partitions PDF.');
        navigate(`/chants/${cree._id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Enregistrement impossible');
    } finally {
      setLoading(false);
    }
  };

  const categories = ['Entrée', 'Offertoire', 'Communion', 'Sortie', 'Louange', 'Adoration', 'Autre'];

  return (
    <div className="space-y-8">
      <button onClick={() => navigate(-1)} className="back-link">
        <ArrowLeft size={16} /> Retour
      </button>
      <div>
        <p className="eyebrow mb-2">Répertoire</p>
        <h1 className="page-title">{id ? 'Modifier le cantique' : 'Nouveau cantique'}</h1>
        <p className="page-subtitle">Les partitions PDF s'ajoutent ensuite depuis la fiche du cantique.</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr_1fr] gap-4">
            <div>
              <label className="label">Numéro</label>
              <input className="input" value={form.numero || ''} onChange={(e) => setForm({ ...form, numero: e.target.value })} placeholder="Ex. 45" />
            </div>
            <div>
              <label className="label">Titre *</label>
              <input className="input" value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} required />
            </div>
            <div>
              <label className="label">Compositeur</label>
              <input className="input" value={form.compositeur} onChange={(e) => setForm({ ...form, compositeur: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="label">Auteur</label>
              <input className="input" value={form.auteur} onChange={(e) => setForm({ ...form, auteur: e.target.value })} />
            </div>
            <div>
              <label className="label">Langue</label>
              <input className="input" list="langues" value={form.langue || ''} onChange={(e) => setForm({ ...form, langue: e.target.value })} placeholder="Ex. Lingala" />
              <datalist id="langues">{['Français', 'Lingala', 'Swahili', 'Kikongo', 'Tshiluba', 'Anglais'].map((l) => <option key={l} value={l} />)}</datalist>
            </div>
            <div>
              <label className="label">Tonalité</label>
              <input className="input" placeholder="Ex. Sol majeur" value={form.tonalite} onChange={(e) => setForm({ ...form, tonalite: e.target.value })} />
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