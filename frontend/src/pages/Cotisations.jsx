import { useEffect, useState } from 'react';
import { Plus, Wallet, CheckCircle, Trash2, Banknote, Smartphone } from 'lucide-react';
import { cotisationService } from '../services/cotisationService';
import { choristeService } from '../services/choristeService';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import { statutTag, initiale } from '../theme';
import { DEVISES, DEVISE_DEFAUT, formatMontant } from '../utils/currency';
import { useAuth } from '../context/AuthContext';
import { peut } from '../utils/roles';

const MODES_PAIEMENT = ['Espèces', 'M-Pesa', 'Airtel Money', 'Orange Money', 'Virement', 'Autre'];
const moisCourant = () => new Date().toISOString().slice(0, 7);

function DeviseSwitch({ value, onChange }) {
  return (
    <div className="segmented w-full">
      {Object.values(DEVISES).map((d) => (
        <button
          key={d.code}
          type="button"
          onClick={() => onChange(d.code)}
          className={`segment flex-1 ${value === d.code ? 'segment-active' : ''}`}
        >
          {d.symbole} · {d.label}
        </button>
      ))}
    </div>
  );
}

export default function Cotisations() {
  const { user } = useAuth();
  const gestion = peut(user, 'cotisations.gerer'); // le responsable consulte, l'administrateur gère
  const [cotisations, setCotisations] = useState([]);
  const [choristes, setChoristes] = useState([]);
  const [stats, setStats] = useState(null);
  const [moisFilter, setMoisFilter] = useState(moisCourant());
  const [deviseFilter, setDeviseFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showGenerer, setShowGenerer] = useState(false);
  const [aPayer, setAPayer] = useState(null);
  const [modePaiement, setModePaiement] = useState('Espèces');

  const [form, setForm] = useState({
    choriste: '', devise: DEVISE_DEFAUT, montant: DEVISES[DEVISE_DEFAUT].montantDefaut, mois: moisCourant(), statut: 'En attente'
  });
  const [genForm, setGenForm] = useState({
    mois: moisCourant(), annee: new Date().getFullYear(), devise: DEVISE_DEFAUT, montant: DEVISES[DEVISE_DEFAUT].montantDefaut
  });

  const load = () => {
    cotisationService.getAll({ mois: moisFilter }).then(({ data }) => setCotisations(data));
    cotisationService.stats({ mois: moisFilter }).then(({ data }) => setStats(data));
  };

  useEffect(() => {
    load();
    choristeService.getAll({ actif: true }).then(({ data }) => setChoristes(data));
  }, [moisFilter]);

  // Changer de devise remet le montant par défaut de cette devise
  const changeDevise = (setter, state) => (devise) =>
    setter({ ...state, devise, montant: DEVISES[devise].montantDefaut });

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

  const handlePayer = async (e) => {
    e.preventDefault();
    try {
      await cotisationService.payer(aPayer._id, modePaiement);
      toast.success('Cotisation marquée payée');
      setAPayer(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur');
    }
  };

  const handleGenerer = async (e) => {
    e.preventDefault();
    try {
      const { data } = await cotisationService.genererMois(genForm);
      toast.success(data.message);
      setShowGenerer(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur');
    }
  };

  const handleDelete = async (c) => {
    if (!confirm(`Supprimer la cotisation de ${c.choriste?.nom || 'ce choriste'} ?`)) return;
    try {
      await cotisationService.remove(c._id);
      toast.success('Cotisation supprimée');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Suppression réservée aux administrateurs');
    }
  };

  const visibles = deviseFilter ? cotisations.filter((c) => (c.devise || 'CDF') === deviseFilter) : cotisations;

  return (
    <div className="space-y-8">
      <div className="page-header">
        <div>
          <p className="eyebrow mb-2">Finances</p>
          <h1 className="page-title">Cotisations</h1>
          <p className="page-subtitle">Cotisations mensuelles en francs congolais (FC) ou en dollars ($)</p>
        </div>
        {gestion && <div className="flex gap-2 flex-wrap">
          <button onClick={() => setShowGenerer(true)} className="btn-secondary">
            <Wallet size={16} /> Générer un mois
          </button>
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus size={16} /> Nouvelle cotisation
          </button>
        </div>}
      </div>

      {/* Filtres */}
      <div className="card flex flex-col sm:flex-row sm:items-end gap-4">
        <div>
          <label className="label">Mois</label>
          <input type="month" className="input sm:w-56" value={moisFilter} onChange={(e) => setMoisFilter(e.target.value)} />
        </div>
        <div>
          <label className="label">Devise</label>
          <div className="segmented">
            {[['', 'Toutes'], ['CDF', 'FC'], ['USD', '$ USD']].map(([v, l]) => (
              <button key={v} onClick={() => setDeviseFilter(v)} className={`segment ${deviseFilter === v ? 'segment-active' : ''}`}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Totaux par devise : jamais additionnés entre eux */}
      {stats?.parDevise && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {['CDF', 'USD'].map((d) => {
            const s = stats.parDevise[d];
            return (
              <div key={d} className="card">
                <div className="flex items-center gap-3 mb-5">
                  <div className={d === 'CDF' ? 'tile-coral' : 'tile-sage'}><Banknote size={20} /></div>
                  <div>
                    <p className="font-semibold text-cream-50">{DEVISES[d].label}</p>
                    <p className="text-xs text-cream-400">{s.nombre} cotisation{s.nombre > 1 ? 's' : ''}</p>
                  </div>
                </div>
                <p className="text-xs uppercase tracking-wider text-cream-400">Reçu</p>
                <p className="font-display text-3xl font-semibold text-cream-50 tabular-nums">{formatMontant(s.recu, d)}</p>
                <div className="progress h-2 mt-4"><div className="progress-bar" style={{ width: `${s.taux}%` }} /></div>
                <div className="flex justify-between text-xs mt-2">
                  <span className="text-cream-400">Attendu : <span className="text-cream-200 tabular-nums">{formatMontant(s.attendu, d)}</span></span>
                  <span className="text-coral-300 font-semibold tabular-nums">{s.taux}%</span>
                </div>
                {s.restant > 0 && (
                  <p className="text-xs text-cream-400 mt-1">Reste à percevoir : <span className="text-gold-300 tabular-nums">{formatMontant(s.restant, d)}</span></p>
                )}
              </div>
            );
          })}
          <div className="card flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-5">
              <div className="tile-gold"><CheckCircle size={20} /></div>
              <p className="font-semibold text-cream-50">Recouvrement</p>
            </div>
            <p className="font-display text-4xl font-semibold text-cream-50">{stats.tauxRecouvrement}%</p>
            <p className="text-xs text-cream-400 mt-1">des cotisations sont réglées</p>
            <div className="flex flex-wrap gap-2 mt-4">
              <span className="tag-sage">{stats.nombrePayes} payée{stats.nombrePayes > 1 ? 's' : ''}</span>
              <span className="tag-gold">{stats.nombreEnAttente} en attente</span>
              {stats.nombreEnRetard > 0 && <span className="tag-rose">{stats.nombreEnRetard} en retard</span>}
            </div>
          </div>
        </div>
      )}

      {/* Tableau */}
      {visibles.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Wallet size={28} /></div>
          <h3 className="section-title mb-1">Aucune cotisation</h3>
          <p className="muted mb-6">{gestion ? 'Générez les cotisations de ce mois en FC ou en $' : "L'administrateur n'a pas encore enregistré les cotisations de ce mois."}</p>
          {gestion && <button onClick={() => setShowGenerer(true)} className="btn-primary mx-auto"><Wallet size={16} /> Générer un mois</button>}
        </div>
      ) : (
        <div className="card p-0 overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Choriste</th>
                <th>Montant</th>
                <th>Statut</th>
                <th>Paiement</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((c) => (
                <tr key={c._id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="avatar w-8 h-8 text-sm">{initiale(c.choriste?.nom)}</div>
                      <span className="font-semibold text-cream-50">{c.choriste?.genre} {c.choriste?.nom}</span>
                    </div>
                  </td>
                  <td>
                    <span className="font-semibold text-cream-50 tabular-nums">{formatMontant(c.montant, c.devise)}</span>
                    <span className="ml-2 text-[10px] font-semibold text-navy-400">{c.devise || 'CDF'}</span>
                  </td>
                  <td><span className={statutTag[c.statut]}>{c.statut}</span></td>
                  <td className="text-cream-400">
                    {c.datePaiement ? (
                      <span className="inline-flex items-center gap-1.5">
                        {c.modePaiement && c.modePaiement !== 'Espèces' ? <Smartphone size={14} /> : <Banknote size={14} />}
                        {new Date(c.datePaiement).toLocaleDateString('fr-FR')} · {c.modePaiement}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="text-right whitespace-nowrap">
                    {gestion && c.statut !== 'Payé' && (
                      <button onClick={() => { setModePaiement('Espèces'); setAPayer(c); }} className="btn-primary btn-sm">
                        <CheckCircle size={14} /> Marquer payé
                      </button>
                    )}
                    {gestion && (
                      <button onClick={() => handleDelete(c)} className="icon-btn-danger ml-1 align-middle" title="Supprimer">
                        <Trash2 size={16} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Nouvelle cotisation */}
      {showForm && (
        <Modal title="Nouvelle cotisation" onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div>
              <label className="label">Choriste *</label>
              <select className="input" value={form.choriste} onChange={(e) => setForm({ ...form, choriste: e.target.value })} required>
                <option value="">— Choisir —</option>
                {choristes.map((c) => <option key={c._id} value={c._id}>{c.genre} {c.nom}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Devise *</label>
              <DeviseSwitch value={form.devise} onChange={changeDevise(setForm, form)} />
            </div>
            <div>
              <label className="label">Montant ({DEVISES[form.devise].symbole}) *</label>
              <input
                type="number" min="0" step={form.devise === 'USD' ? '0.01' : '1'} className="input"
                value={form.montant} onChange={(e) => setForm({ ...form, montant: Number(e.target.value) })} required
              />
            </div>
            <div>
              <label className="label">Mois *</label>
              <input type="month" className="input" value={form.mois} onChange={(e) => setForm({ ...form, mois: e.target.value })} required />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1 justify-center">Annuler</button>
              <button type="submit" className="btn-primary flex-1 justify-center">Enregistrer</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Générer un mois */}
      {showGenerer && (
        <Modal title="Générer les cotisations du mois" onClose={() => setShowGenerer(false)}>
          <form onSubmit={handleGenerer} className="p-6 space-y-5">
            <p className="text-sm text-cream-300">Crée automatiquement une cotisation pour chaque choriste actif.</p>
            <div>
              <label className="label">Mois *</label>
              <input type="month" className="input" value={genForm.mois} onChange={(e) => setGenForm({ ...genForm, mois: e.target.value, annee: Number(e.target.value.slice(0, 4)) })} required />
            </div>
            <div>
              <label className="label">Devise *</label>
              <DeviseSwitch value={genForm.devise} onChange={changeDevise(setGenForm, genForm)} />
            </div>
            <div>
              <label className="label">Montant par choriste ({DEVISES[genForm.devise].symbole}) *</label>
              <input
                type="number" min="0" step={genForm.devise === 'USD' ? '0.01' : '1'} className="input"
                value={genForm.montant} onChange={(e) => setGenForm({ ...genForm, montant: Number(e.target.value) })} required
              />
              <p className="hint">Total prévu : {formatMontant(genForm.montant * choristes.length, genForm.devise)} pour {choristes.length} choriste{choristes.length > 1 ? 's' : ''}</p>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowGenerer(false)} className="btn-secondary flex-1 justify-center">Annuler</button>
              <button type="submit" className="btn-primary flex-1 justify-center">Générer</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Marquer payé */}
      {aPayer && (
        <Modal title="Enregistrer le paiement" onClose={() => setAPayer(null)}>
          <form onSubmit={handlePayer} className="p-6 space-y-5">
            <div className="surface p-4 flex items-center justify-between">
              <span className="font-semibold text-cream-50">{aPayer.choriste?.genre} {aPayer.choriste?.nom}</span>
              <span className="font-display text-xl font-semibold text-coral-300 tabular-nums">{formatMontant(aPayer.montant, aPayer.devise)}</span>
            </div>
            <div>
              <label className="label">Mode de paiement</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {MODES_PAIEMENT.map((m) => (
                  <button
                    key={m} type="button" onClick={() => setModePaiement(m)}
                    className={`px-3 py-2.5 rounded-xl text-sm font-medium border transition-all ${
                      modePaiement === m
                        ? 'bg-coral-500/15 border-coral-500/60 text-coral-200'
                        : 'bg-navy-900/60 border-navy-700 text-cream-300 hover:border-navy-500'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setAPayer(null)} className="btn-secondary flex-1 justify-center">Annuler</button>
              <button type="submit" className="btn-primary flex-1 justify-center"><CheckCircle size={16} /> Confirmer</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
