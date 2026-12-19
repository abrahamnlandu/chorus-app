import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, GripVertical } from 'lucide-react';
import { programmeService } from '../services/programmeService';
import { chantService } from '../services/chantService';
import toast from 'react-hot-toast';

const TYPES = ['Louange', 'Adoration', 'Chant', 'Prière', 'Prédication', 'Annonces', 'Offrande', 'Autre'];

export default function ProgrammeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [chants, setChants] = useState([]);
  const [form, setForm] = useState({
    titre: '', date: new Date().toISOString().slice(0, 10),
    heureDebut: '', heureFin: '', theme: '', verset: '',
    predicteur: '', conducteur: '', statut: 'Brouillon',
    items: []
  });

  useEffect(() => {
    chantService.getAll().then(({ data }) => setChants(data));
    if (id) programmeService.getOne(id).then(({ data }) => setForm({ ...data, date: data.date.slice(0, 10) }));
  }, [id]);

  const addItem = () => {
    setForm({
      ...form,
      items: [...form.items, { ordre: form.items.length + 1, titre: '', type: 'Chant', description: '', responsable: '', chantId: '', duree: '' }]
    });
  };

  const updateItem = (idx, field, value) => {
    const items = [...form.items];
    items[idx] = { ...items[idx], [field]: value };
    setForm({ ...form, items });
  };

  const removeItem = (idx) => {
    const items = form.items.filter((_, i) => i !== idx).map((it, i) => ({ ...it, ordre: i + 1 }));
    setForm({ ...form, items });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        items: form.items.map((it) => ({
          ...it,
          chantId: it.chantId || undefined,
          duree: it.duree ? Number(it.duree) : undefined
        }))
      };
      if (id) {
        await programmeService.update(id, payload);
        toast.success('Programme mis à jour');
      } else {
        await programmeService.create(payload);
        toast.success('Programme créé');
      }
      navigate('/programmes');
    } catch {
      toast.error('Erreur');
    }
  };

  return (
    <div className="space-y-6">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900">
        <ArrowLeft size={18} /> Retour
      </button>
      <h1 className="text-2xl font-bold">{id ? 'Modifier le programme' : 'Nouveau programme'}</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Titre *</label>
              <input className="input" value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} required placeholder="Ex: Culte de louange" />
            </div>
            <div>
              <label className="label">Date *</label>
              <input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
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
            <label className="label">Thème</label>
            <input className="input" value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} placeholder="Ex: La puissance de la foi" />
          </div>
          <div>
            <label className="label">Verset biblique</label>
            <textarea className="input" rows="2" value={form.verset} onChange={(e) => setForm({ ...form, verset: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Prédicateur</label>
              <input className="input" value={form.predicteur} onChange={(e) => setForm({ ...form, predicteur: e.target.value })} />
            </div>
            <div>
              <label className="label">Conducteur</label>
              <input className="input" value={form.conducteur} onChange={(e) => setForm({ ...form, conducteur: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Statut</label>
            <select className="input max-w-xs" value={form.statut} onChange={(e) => setForm({ ...form, statut: e.target.value })}>
              <option>Brouillon</option>
              <option>Validé</option>
              <option>Publié</option>
            </select>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Déroulement</h2>
            <button type="button" onClick={addItem} className="btn-secondary text-sm"><Plus size={14} /> Ajouter</button>
          </div>
          {form.items.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">Aucun élément. Cliquez sur Ajouter pour commencer.</p>
          ) : (
            <div className="space-y-3">
              {form.items.map((it, idx) => (
                <div key={idx} className="p-4 border rounded-lg bg-gray-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <GripVertical size={16} className="text-gray-400" />
                      <span className="text-sm font-semibold text-gray-700">#{idx + 1}</span>
                    </div>
                    <button type="button" onClick={() => removeItem(idx)} className="p-1 text-red-600 hover:bg-red-50 rounded">
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="label text-xs">Type</label>
                      <select className="input" value={it.type} onChange={(e) => updateItem(idx, 'type', e.target.value)}>
                        {TYPES.map((t) => <option key={t}>{t}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label text-xs">Titre</label>
                      <input className="input" value={it.titre} onChange={(e) => updateItem(idx, 'titre', e.target.value)} placeholder="Ex: Louange d'ouverture" />
                    </div>
                    <div>
                      <label className="label text-xs">Chant lié</label>
                      <select className="input" value={it.chantId || ''} onChange={(e) => updateItem(idx, 'chantId', e.target.value)}>
                        <option value="">—</option>
                        {chants.map((c) => <option key={c._id} value={c._id}>{c.titre}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="label text-xs">Responsable</label>
                      <input className="input" value={it.responsable || ''} onChange={(e) => updateItem(idx, 'responsable', e.target.value)} />
                    </div>
                    <div>
                      <label className="label text-xs">Durée (min)</label>
                      <input type="number" className="input" value={it.duree || ''} onChange={(e) => updateItem(idx, 'duree', e.target.value)} />
                    </div>
                    <div>
                      <label className="label text-xs">Description</label>
                      <input className="input" value={it.description || ''} onChange={(e) => updateItem(idx, 'description', e.target.value)} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1 justify-center">Annuler</button>
          <button type="submit" className="btn-primary flex-1 justify-center">Enregistrer</button>
        </div>
      </form>
    </div>
  );
}