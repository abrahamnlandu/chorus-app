import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, X, AlertCircle } from 'lucide-react';
import { choristeService } from '../services/choristeService';
import { presenceService } from '../services/presenceService';
import toast from 'react-hot-toast';

const PUPITRES = ['Soprano', 'Alto', 'Tenor', 'Basse'];

export default function PresenceForm() {
  const navigate = useNavigate();
  const [choristes, setChoristes] = useState([]);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    type: 'Culte',
    titre: '',
    observations: ''
  });
  const [statuses, setStatuses] = useState({}); // id -> 'present' | 'absent' | 'excuse'
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    choristeService.getAll({ actif: true }).then(({ data }) => {
      setChoristes(data);
      const init = {};
      data.forEach((c) => { init[c._id] = 'present'; });
      setStatuses(init);
    });
  }, []);

  const setStatus = (id, status) => setStatuses((s) => ({ ...s, [id]: status }));
  const setAll = (status) => {
    const s = {};
    choristes.forEach((c) => { s[c._id] = status; });
    setStatuses(s);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const presents = [], absents = [], excuses = [];
      Object.entries(statuses).forEach(([id, s]) => {
        if (s === 'present') presents.push(id);
        else if (s === 'absent') absents.push(id);
        else excuses.push(id);
      });
      await presenceService.create({
        ...form,
        choristesPresents: presents,
        choristesAbsents: absents,
        choristesExcuses: excuses
      });
      toast.success('Pointage enregistré ✅');
      navigate('/presences');
    } catch (err) {
      toast.error('Erreur lors de l\'enregistrement');
    } finally {
      setLoading(false);
    }
  };

  const counts = {
    present: Object.values(statuses).filter((s) => s === 'present').length,
    absent: Object.values(statuses).filter((s) => s === 'absent').length,
    excuse: Object.values(statuses).filter((s) => s === 'excuse').length
  };

  return (
    <div className="space-y-8">
      <button onClick={() => navigate(-1)} className="back-link">
        <ArrowLeft size={16} /> Retour
      </button>

      <div>
        <p className="eyebrow mb-2">Suivi</p>
        <h1 className="page-title">Nouveau pointage</h1>
        <p className="page-subtitle">Marquez la présence de chaque choriste</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">Date *</label>
              <input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            </div>
            <div>
              <label className="label">Type *</label>
              <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option>Culte</option>
                <option>Répétition</option>
                <option>Répétition générale</option>
                <option>Autre</option>
              </select>
            </div>
            <div>
              <label className="label">Titre (optionnel)</label>
              <input className="input" placeholder="Ex: Culte du dimanche" value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex gap-3 text-sm">
              <span className="tag-sage">{counts.present} présents</span>
              <span className="tag-rose">{counts.absent} absents</span>
              <span className="tag-gold">{counts.excuse} excusés</span>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setAll('present')} className="btn-secondary btn-sm">Tous présents</button>
              <button type="button" onClick={() => setAll('absent')} className="btn-secondary btn-sm">Tous absents</button>
            </div>
          </div>

          <div className="space-y-6">
            {PUPITRES.map((pupitre) => {
              const list = choristes.filter((c) => c.pupitre === pupitre);
              if (list.length === 0) return null;
              return (
                <div key={pupitre}>
                  <h3 className="section-title mb-3 flex items-center gap-2">
                    {pupitre}
                    <span className="text-xs text-cream-400 font-sans font-normal">({list.length})</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {list.map((c) => (
                      <div key={c._id} className="surface flex items-center justify-between p-3">
                        <span className="text-sm font-semibold text-cream-50 truncate">
                          {c.genre} {c.nom}
                        </span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => setStatus(c._id, 'present')}
                            className={`p-2 rounded-lg transition-colors ${statuses[c._id] === 'present' ? 'bg-sage-400 text-navy-950' : 'bg-navy-900 text-navy-400 hover:text-sage-300 hover:bg-sage-400/10'}`}
                            title="Présent"
                          >
                            <Check size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatus(c._id, 'absent')}
                            className={`p-2 rounded-lg transition-colors ${statuses[c._id] === 'absent' ? 'bg-rose-400 text-navy-950' : 'bg-navy-900 text-navy-400 hover:text-rose-300 hover:bg-rose-400/10'}`}
                            title="Absent"
                          >
                            <X size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatus(c._id, 'excuse')}
                            className={`p-2 rounded-lg transition-colors ${statuses[c._id] === 'excuse' ? 'bg-gold-400 text-navy-950' : 'bg-navy-900 text-navy-400 hover:text-gold-300 hover:bg-gold-400/10'}`}
                            title="Excusé"
                          >
                            <AlertCircle size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <label className="label">Observations</label>
          <textarea className="input" rows="3" value={form.observations} onChange={(e) => setForm({ ...form, observations: e.target.value })} placeholder="Remarques sur la séance..." />
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1 justify-center">Annuler</button>
          <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
            {loading ? 'Enregistrement...' : 'Enregistrer le pointage'}
          </button>
        </div>
      </form>
    </div>
  );
}