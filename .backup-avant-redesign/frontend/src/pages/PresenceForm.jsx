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
    <div className="space-y-6">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900">
        <ArrowLeft size={18} /> Retour
      </button>

      <div>
        <h1 className="text-2xl font-bold text-gray-900">Nouveau pointage</h1>
        <p className="text-gray-500">Marquez la présence de chaque choriste</p>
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
              <span className="badge bg-emerald-100 text-emerald-700">✅ {counts.present} présents</span>
              <span className="badge bg-red-100 text-red-700">❌ {counts.absent} absents</span>
              <span className="badge bg-amber-100 text-amber-700">⚠️ {counts.excuse} excusés</span>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setAll('present')} className="btn-secondary text-sm">Tous présents</button>
              <button type="button" onClick={() => setAll('absent')} className="btn-secondary text-sm">Tous absents</button>
            </div>
          </div>

          <div className="space-y-6">
            {PUPITRES.map((pupitre) => {
              const list = choristes.filter((c) => c.pupitre === pupitre);
              if (list.length === 0) return null;
              return (
                <div key={pupitre}>
                  <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    {pupitre}
                    <span className="text-xs text-gray-400 font-normal">({list.length})</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {list.map((c) => (
                      <div key={c._id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                        <span className="text-sm font-medium text-gray-900 truncate">
                          {c.genre} {c.nom}
                        </span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => setStatus(c._id, 'present')}
                            className={`p-1.5 rounded ${statuses[c._id] === 'present' ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-emerald-100'}`}
                            title="Présent"
                          >
                            <Check size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatus(c._id, 'absent')}
                            className={`p-1.5 rounded ${statuses[c._id] === 'absent' ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-red-100'}`}
                            title="Absent"
                          >
                            <X size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatus(c._id, 'excuse')}
                            className={`p-1.5 rounded ${statuses[c._id] === 'excuse' ? 'bg-amber-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-amber-100'}`}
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