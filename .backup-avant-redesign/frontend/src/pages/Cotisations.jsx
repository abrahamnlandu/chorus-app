import { useEffect, useState } from 'react';
import { Plus, DollarSign, Wallet, TrendingUp, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { cotisationService } from '../services/cotisationService';
import { choristeService } from '../services/choristeService';
import toast from 'react-hot-toast';

export default function Cotisations() {
  const [cotisations, setCotisations] = useState([]);
  const [choristes, setChoristes] = useState([]);
  const [stats, setStats] = useState({ totalAttendu: 0, totalRecu: 0, tauxRecouvrement: 0 });
  const [moisFilter, setMoisFilter] = useState(new Date().toISOString().slice(0, 7));
  const [showForm, setShowForm] = useState(false);
  const [showGenerer, setShowGenerer] = useState(false);
  const [form, setForm] = useState({ choriste: '', montant: 5000, mois: new Date().toISOString().slice(0, 7), statut: 'En attente' });
  const [genForm, setGenForm] = useState({ mois: new Date().toISOString().slice(0, 7), annee: new Date().getFullYear(), montant: 5000 });

  const load = () => {
    cotisationService.getAll({ mois: moisFilter }).then(({ data }) => setCotisations(data));
    cotisationService.stats({ mois: moisFilter }).then(({ data }) => setStats(data));
  };

  useEffect(() => {
    load();
    choristeService.getAll({ actif: true }).then(({ data }) => setChoristes(data));
  }, [moisFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await cotisationService.create({ ...form, annee: Number(form.mois.slice(0, 4)) });
      toast.success('Cotisation ajoutée');
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur');
    }
  };

  const handlePayer = async (id) => {
    await cotisationService.payer(id, 'Espèces');
    toast.success('Cotisation marquée payée ✅');
    load();
  };

  const handleGenerer = async (e) => {
    e.preventDefault();
    const { data } = await cotisationService.genererMois(genForm);
    toast.success(data.message);
    setShowGenerer(false);
    load();
  };

  const statutColors = {
    'Payé': 'bg-emerald-100 text-emerald-700',
    'En attente': 'bg-amber-100 text-amber-700',
    'En retard': 'bg-red-100 text-red-700'
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cotisations</h1>
          <p className="text-gray-500">Gestion des cotisations mensuelles</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowGenerer(true)} className="btn-secondary">
            <Wallet size={16} /> Générer un mois
          </button>
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus size={16} /> Nouvelle cotisation
          </button>
        </div>
      </div>

      <div className="card">
        <label className="label">Mois</label>
        <input type="month" className="input max-w-xs" value={moisFilter} onChange={(e) => setMoisFilter(e.target.value)} />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-blue-500 text-white flex items-center justify-center"><DollarSign size={20} /></div>
            <p className="text-sm text-gray-500">Total attendu</p>
          </div>
          <p className="text-2xl font-bold">{stats.totalAttendu.toLocaleString('fr-FR')} FCFA</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-emerald-500 text-white flex items-center justify-center"><CheckCircle size={20} /></div>
            <p className="text-sm text-gray-500">Total reçu</p>
          </div>
          <p className="text-2xl font-bold">{stats.totalRecu.toLocaleString('fr-FR')} FCFA</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-purple-500 text-white flex items-center justify-center"><TrendingUp size={20} /></div>
            <p className="text-sm text-gray-500">Taux recouvrement</p>
          </div>
          <p className="text-2xl font-bold">{stats.tauxRecouvrement}%</p>
        </div>
      </div>

      {/* Table */}
      {cotisations.length === 0 ? (
        <div className="card text-center py-16">
          <Wallet className="mx-auto text-gray-300 mb-4" size={48} />
          <h3 className="text-lg font-semibold mb-1">Aucune cotisation</h3>
          <p className="text-gray-500">Générez les cotisations pour ce mois</p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Choriste</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Montant</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Statut</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Date paiement</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {cotisations.map((c) => (
                <tr key={c._id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="py-3 px-4 font-medium">{c.choriste?.genre} {c.choriste?.nom}</td>
                  <td className="py-3 px-4 font-semibold">{c.montant.toLocaleString('fr-FR')} FCFA</td>
                  <td className="py-3 px-4"><span className={`badge ${statutColors[c.statut]}`}>{c.statut}</span></td>
                  <td className="py-3 px-4 text-sm text-gray-500">
                    {c.datePaiement ? new Date(c.datePaiement).toLocaleDateString('fr-FR') : '—'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {c.statut !== 'Payé' && (
                      <button onClick={() => handlePayer(c._id)} className="btn-primary text-sm">
                        <CheckCircle size={14} /> Marquer payé
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Form nouvelle cotisation */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md">
            <div className="p-6 border-b flex justify-between items-center">
              <h2 className="font-semibold">Nouvelle cotisation</h2>
              <button onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-100 rounded-lg">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="label">Choriste *</label>
                <select className="input" value={form.choriste} onChange={(e) => setForm({ ...form, choriste: e.target.value })} required>
                  <option value="">— Choisir —</option>
                  {choristes.map((c) => <option key={c._id} value={c._id}>{c.genre} {c.nom}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Montant (FCFA) *</label>
                <input type="number" className="input" value={form.montant} onChange={(e) => setForm({ ...form, montant: Number(e.target.value) })} required />
              </div>
              <div>
                <label className="label">Mois *</label>
                <input type="month" className="input" value={form.mois} onChange={(e) => setForm({ ...form, mois: e.target.value })} required />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1 justify-center">Annuler</button>
                <button type="submit" className="btn-primary flex-1 justify-center">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Form générer mois */}
      {showGenerer && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md">
            <div className="p-6 border-b flex justify-between items-center">
              <h2 className="font-semibold">Générer cotisations du mois</h2>
              <button onClick={() => setShowGenerer(false)} className="p-2 hover:bg-gray-100 rounded-lg">✕</button>
            </div>
            <form onSubmit={handleGenerer} className="p-6 space-y-4">
              <p className="text-sm text-gray-600">Génère automatiquement une cotisation pour chaque choriste actif.</p>
              <div>
                <label className="label">Mois *</label>
                <input type="month" className="input" value={genForm.mois} onChange={(e) => setGenForm({ ...genForm, mois: e.target.value, annee: Number(e.target.value.slice(0, 4)) })} required />
              </div>
              <div>
                <label className="label">Montant (FCFA) *</label>
                <input type="number" className="input" value={genForm.montant} onChange={(e) => setGenForm({ ...genForm, montant: Number(e.target.value) })} required />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowGenerer(false)} className="btn-secondary flex-1 justify-center">Annuler</button>
                <button type="submit" className="btn-primary flex-1 justify-center">Générer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}