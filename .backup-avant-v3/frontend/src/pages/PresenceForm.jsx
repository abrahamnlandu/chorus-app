import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, X, AlertCircle, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { choristeService } from '../services/choristeService';
import { presenceService } from '../services/presenceService';
import { PageHeader } from '../components/ui';
import { PUPITRES, pupitreTag, initiale, nomComplet, isoJour } from '../theme';

const NOMS_JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

// Type de séance attendu selon le jour : répétition le mardi et le samedi, culte mercredi, jeudi et dimanche
const typeDuJour = (iso) => {
  const j = new Date(`${iso}T12:00:00`).getDay();
  return [2, 6].includes(j) ? 'Répétition' : [3, 4, 0].includes(j) ? 'Culte' : 'Répétition';
};
const titreDuJour = (iso, type) => `${type === 'Culte' ? 'Culte' : 'Répétition'} du ${NOMS_JOURS[new Date(`${iso}T12:00:00`).getDay()]}`;

const BOUTONS = [
  ['present', 'Présent', Check, 'bg-sage-400 text-navy-950', 'hover:text-sage-300 hover:bg-sage-400/10'],
  ['excuse', 'Excusé', AlertCircle, 'bg-gold-400 text-navy-950', 'hover:text-gold-300 hover:bg-gold-400/10'],
  ['absent', 'Absent', X, 'bg-rose-400 text-navy-950', 'hover:text-rose-300 hover:bg-rose-400/10']
];

export default function PresenceForm() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const dateInit = params.get('date') || isoJour();
  const typeInit = params.get('type') || typeDuJour(dateInit);
  const [choristes, setChoristes] = useState([]);
  const [form, setForm] = useState({
    date: dateInit, type: typeInit, section: 'Toute la chorale',
    titre: titreDuJour(dateInit, typeInit), observations: '', seance: params.get('seance') || undefined
  });
  const [titreModifie, setTitreModifie] = useState(false);
  const [statuses, setStatuses] = useState({});
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    choristeService.getAll({ actif: true }).then(({ data }) => {
      setChoristes(data);
      const init = {};
      data.forEach((c) => { init[c._id] = 'present'; });
      setStatuses(init);
    });
  }, []);

  const changerDate = (date) => {
    const type = typeDuJour(date);
    setForm((f) => ({ ...f, date, type, titre: titreModifie ? f.titre : titreDuJour(date, type) }));
  };
  const changerType = (type) => setForm((f) => ({ ...f, type, titre: titreModifie ? f.titre : titreDuJour(f.date, type) }));

  const concernes = useMemo(() => choristes.filter((c) =>
    form.section === 'Toute la chorale' || (c.section || 'Voix') === form.section
  ), [choristes, form.section]);

  const groupes = useMemo(() => {
    const filtre = (c) => !q || nomComplet(c).toLowerCase().includes(q.toLowerCase());
    const g = PUPITRES.map((p) => [p, concernes.filter((c) => c.section !== 'Instrumentale' && c.pupitre === p && filtre(c))]);
    g.push(['Chorale instrumentale', concernes.filter((c) => c.section === 'Instrumentale' && filtre(c))]);
    return g.filter(([, l]) => l.length);
  }, [concernes, q]);

  const setStatus = (id, status) => setStatuses((s) => ({ ...s, [id]: status }));
  const setAll = (status, liste = concernes) => setStatuses((s) => {
    const n = { ...s };
    liste.forEach((c) => { n[c._id] = status; });
    return n;
  });

  const counts = { present: 0, absent: 0, excuse: 0 };
  concernes.forEach((c) => { counts[statuses[c._id] || 'present']++; });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const presents = [], absents = [], excuses = [];
      concernes.forEach((c) => {
        const s = statuses[c._id] || 'present';
        (s === 'present' ? presents : s === 'absent' ? absents : excuses).push(c._id);
      });
      await presenceService.create({ ...form, choristesPresents: presents, choristesAbsents: absents, choristesExcuses: excuses });
      toast.success('Liste de présence enregistrée');
      navigate('/presences');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Enregistrement impossible');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <button onClick={() => navigate(-1)} className="back-link"><ArrowLeft size={16} /> Retour</button>

      <PageHeader eyebrow="Présences" title="Nouvelle liste de présence"
        subtitle="Tout le monde est marqué présent par défaut : il suffit d'indiquer les absents et les excusés." />

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="label">Date *</label>
              <input type="date" className="input" value={form.date} onChange={(e) => changerDate(e.target.value)} required />
            </div>
            <div>
              <label className="label">Séance *</label>
              <select className="input" value={form.type} onChange={(e) => changerType(e.target.value)}>
                <option>Répétition</option>
                <option>Culte</option>
                <option>Répétition générale</option>
                <option>Autre</option>
              </select>
            </div>
            <div>
              <label className="label">Qui est pointé</label>
              <select className="input" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })}>
                <option>Toute la chorale</option>
                <option value="Voix">Chorale voix</option>
                <option value="Instrumentale">Chorale instrumentale</option>
              </select>
            </div>
            <div>
              <label className="label">Intitulé</label>
              <input className="input" value={form.titre} onChange={(e) => { setTitreModifie(true); setForm({ ...form, titre: e.target.value }); }} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-6">
            <div className="flex gap-2 text-sm">
              <span className="tag-sage">{counts.present} présent{counts.present > 1 ? 's' : ''}</span>
              <span className="tag-gold">{counts.excuse} excusé{counts.excuse > 1 ? 's' : ''}</span>
              <span className="tag-rose">{counts.absent} absent{counts.absent > 1 ? 's' : ''}</span>
            </div>
            <div className="relative lg:ml-auto lg:w-64">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
              <input className="input py-2 pl-10" placeholder="Trouver un choriste…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setAll('present')} className="btn-secondary btn-sm">Tous présents</button>
              <button type="button" onClick={() => setAll('absent')} className="btn-secondary btn-sm">Tous absents</button>
            </div>
          </div>

          {concernes.length === 0 && <p className="text-center text-cream-400 py-8">Aucun choriste actif dans cette section.</p>}

          <div className="space-y-8">
            {groupes.map(([titre, list]) => (
              <div key={titre}>
                <div className="flex items-center gap-3 mb-3">
                  <h3 className="section-title">{titre}</h3>
                  <span className="text-xs text-cream-400">{list.filter((c) => (statuses[c._id] || 'present') === 'present').length} / {list.length}</span>
                  <button type="button" onClick={() => setAll('present', list)} className="ml-auto text-xs text-cream-400 hover:text-coral-300">Tous présents</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {list.map((c) => {
                    const st = statuses[c._id] || 'present';
                    return (
                      <div key={c._id} className={`surface flex items-center gap-3 p-2.5 pl-3 transition-colors ${st === 'absent' ? 'border-rose-400/30' : st === 'excuse' ? 'border-gold-400/30' : ''}`}>
                        <div className="avatar w-8 h-8 text-xs">{initiale(c.nom)}</div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-cream-50 truncate">{nomComplet(c)}</p>
                          {(c.instrument || (titre === 'Chorale instrumentale' && c.pupitre)) && (
                            <p className="text-xs text-cream-400 truncate">{c.instrument}{c.pupitre && titre === 'Chorale instrumentale' && <span className={`${pupitreTag[c.pupitre]} ml-1`}>{c.pupitre}</span>}</p>
                          )}
                        </div>
                        <div className="flex gap-1">
                          {BOUTONS.map(([v, l, Icon, actif, survol]) => (
                            <button key={v} type="button" onClick={() => setStatus(c._id, v)} title={l} aria-label={l}
                              className={`p-2 rounded-lg transition-colors ${st === v ? actif : `bg-navy-900 text-navy-400 ${survol}`}`}>
                              <Icon size={16} />
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <label className="label">Observations</label>
          <textarea className="input" rows="3" value={form.observations} onChange={(e) => setForm({ ...form, observations: e.target.value })} placeholder="Remarques sur la séance…" />
        </div>

        <div className="flex gap-3 sticky bottom-4">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1 justify-center">Annuler</button>
          <button type="submit" disabled={loading || !concernes.length} className="btn-primary flex-1 justify-center">
            {loading ? 'Enregistrement…' : `Enregistrer la liste (${concernes.length})`}
          </button>
        </div>
      </form>
    </div>
  );
}
