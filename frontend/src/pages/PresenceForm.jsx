import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, X, AlertCircle, Clock, Search, Mic2, CalendarCheck, Printer } from 'lucide-react';
import { imprimerFeuillePresence } from '../utils/impression';
import toast from 'react-hot-toast';
import { choristeService } from '../services/choristeService';
import { presenceService } from '../services/presenceService';
import { planningService } from '../services/planningService';
import { userService } from '../services/userService';
import { PageHeader } from '../components/ui';
import Loader from '../components/Loader';
import { estDirigeant } from '../utils/roles';
import { PUPITRES, pupitreTag, initiale, nomComplet, isoJour, sectionsDe, estVoix, estInstrumentiste } from '../theme';

const NOMS_JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const EXTERNE = '__externe__';

// Type de séance attendu selon le jour : répétition le mardi et le samedi, culte mercredi, jeudi et dimanche
const typeDuJour = (iso) => {
  const j = new Date(`${iso}T12:00:00`).getDay();
  return [2, 6].includes(j) ? 'Répétition' : [3, 4, 0].includes(j) ? 'Culte' : 'Répétition';
};
const titreDuJour = (iso, type) => `${type === 'Culte' ? 'Culte' : 'Répétition'} du ${NOMS_JOURS[new Date(`${iso}T12:00:00`).getDay()]}`;
const idDe = (v) => (v && typeof v === 'object' ? v._id : v) || '';

const BOUTONS = [
  ['present', 'Présent', Check, 'bg-sage-400 text-navy-950', 'hover:text-sage-300 hover:bg-sage-400/10'],
  ['retard', 'En retard', Clock, 'bg-coral-400 text-navy-950', 'hover:text-coral-300 hover:bg-coral-400/10'],
  ['excuse', 'Excusé', AlertCircle, 'bg-gold-400 text-navy-950', 'hover:text-gold-300 hover:bg-gold-400/10'],
  ['absent', 'Absent', X, 'bg-rose-400 text-navy-950', 'hover:text-rose-300 hover:bg-rose-400/10']
];
const BORDURE = { absent: 'border-rose-400/30', excuse: 'border-gold-400/30', retard: 'border-coral-400/30' };

export default function PresenceForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const edition = !!id;
  const [params] = useSearchParams();
  const dateInit = params.get('date') || isoJour();
  const typeInit = params.get('type') || typeDuJour(dateInit);
  const [choristes, setChoristes] = useState([]);
  const [dirigeants, setDirigeants] = useState([]);
  const [seances, setSeances] = useState([]);
  const [form, setForm] = useState({
    date: dateInit, type: typeInit, section: 'Toute la chorale',
    titre: titreDuJour(dateInit, typeInit), observations: '', seance: params.get('seance') || '',
    dirigeant: '', dirigeantExterne: ''
  });
  const [externe, setExterne] = useState(false);
  const [dirigeantChoisi, setDirigeantChoisi] = useState(false);
  const [titreModifie, setTitreModifie] = useState(false);
  const [statuses, setStatuses] = useState({});
  const [q, setQ] = useState('');
  const [pret, setPret] = useState(false);
  const [loading, setLoading] = useState(false);

  // Chargement : choristes actifs, dirigeants, et la liste existante en modification
  useEffect(() => {
    Promise.all([
      choristeService.getAll({ actif: true }),
      userService.equipe().catch(() => ({ data: [] })),
      edition ? presenceService.getOne(id) : Promise.resolve(null)
    ]).then(([{ data: liste }, { data: equipe }, existante]) => {
      setDirigeants(equipe.filter(estDirigeant));
      const init = {};
      let tous = liste;
      if (existante) {
        const p = existante.data;
        const marquer = (l, st) => (l || []).forEach((c) => { init[idDe(c)] = st; });
        marquer(p.choristesPresents, 'present');
        marquer(p.choristesRetard, 'retard');
        marquer(p.choristesAbsents, 'absent');
        marquer(p.choristesExcuses, 'excuse');
        // Les choristes pointés devenus inactifs restent dans la liste
        const connus = new Set(liste.map((c) => c._id));
        const anciens = [...(p.choristesPresents || []), ...(p.choristesAbsents || []), ...(p.choristesExcuses || [])]
          .filter((c) => typeof c === 'object' && !connus.has(c._id));
        tous = [...liste, ...anciens.filter((c, i, a) => a.findIndex((x) => x._id === c._id) === i)];
        setForm({
          date: p.date.slice(0, 10), type: p.type, section: p.section || 'Toute la chorale',
          titre: p.titre || '', observations: p.observations || '', seance: idDe(p.seance),
          dirigeant: idDe(p.dirigeant), dirigeantExterne: p.dirigeantExterne || ''
        });
        setExterne(!p.dirigeant && !!p.dirigeantExterne);
        setDirigeantChoisi(true);
        setTitreModifie(true);
      } else {
        liste.forEach((c) => { init[c._id] = 'present'; });
      }
      setChoristes(tous);
      setStatuses(init);
      setPret(true);
    }).catch(() => {
      toast.error('Chargement impossible');
      setPret(true);
    });
  }, [id, edition]);

  // Séances du planning ce jour-là, pour rattacher la liste et proposer le dirigeant prévu
  useEffect(() => {
    if (!form.date) return;
    planningService.getAll({ debut: form.date, fin: form.date })
      .then(({ data }) => setSeances(data.filter((s) => s.statut !== 'Annulée')))
      .catch(() => setSeances([]));
  }, [form.date]);

  const seanceDuJour = useMemo(() => {
    if (form.seance) return seances.find((s) => s._id === form.seance);
    return seances.find((s) => s.type === form.type);
  }, [seances, form.seance, form.type]);

  // Pré-remplit le dirigeant avec celui prévu au planning, tant qu'on n'a rien choisi
  useEffect(() => {
    if (dirigeantChoisi || !seanceDuJour?.dirigeant) return;
    setForm((f) => ({ ...f, dirigeant: idDe(seanceDuJour.dirigeant), dirigeantExterne: '' }));
    setExterne(false);
  }, [seanceDuJour, dirigeantChoisi]);

  const changerDate = (date) => {
    const type = typeDuJour(date);
    setForm((f) => ({ ...f, date, type, seance: '', titre: titreModifie ? f.titre : titreDuJour(date, type) }));
  };
  const changerType = (type) => setForm((f) => ({ ...f, type, seance: '', titre: titreModifie ? f.titre : titreDuJour(f.date, type) }));
  const choisirDirigeant = (v) => {
    setDirigeantChoisi(true);
    if (v === EXTERNE) { setExterne(true); setForm((f) => ({ ...f, dirigeant: '' })); }
    else { setExterne(false); setForm((f) => ({ ...f, dirigeant: v, dirigeantExterne: '' })); }
  };

  const concernes = useMemo(() => choristes.filter((c) =>
    form.section === 'Toute la chorale' || sectionsDe(c).includes(form.section)
  ), [choristes, form.section]);

  const groupes = useMemo(() => {
    const filtre = (c) => !q || nomComplet(c).toLowerCase().includes(q.toLowerCase());
    const g = PUPITRES.map((p) => [p, concernes.filter((c) => form.section !== 'Instrumentale' && estVoix(c) && c.pupitre === p && filtre(c))]);
    g.push(['Chorale instrumentale', concernes.filter((c) => estInstrumentiste(c) && (form.section === 'Instrumentale' || !estVoix(c) || !c.pupitre) && filtre(c))]);
    return g.filter(([, l]) => l.length);
  }, [concernes, q, form.section]);

  const statutDe = (cid) => statuses[cid] || 'present';
  const setStatus = (cid, status) => setStatuses((s) => ({ ...s, [cid]: status }));
  const setAll = (status, liste = concernes) => setStatuses((s) => {
    const n = { ...s };
    liste.forEach((c) => { n[c._id] = status; });
    return n;
  });

  const counts = { present: 0, retard: 0, absent: 0, excuse: 0 };
  concernes.forEach((c) => { counts[statutDe(c._id)]++; });
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (externe && !form.dirigeantExterne.trim()) return toast.error('Indiquez le nom du dirigeant invité');
    setLoading(true);
    try {
      const presents = [], retard = [], absents = [], excuses = [];
      concernes.forEach((c) => {
        const s = statutDe(c._id);
        if (s === 'retard') { retard.push(c._id); presents.push(c._id); }
        else (s === 'present' ? presents : s === 'absent' ? absents : excuses).push(c._id);
      });
      const data = {
        ...form,
        seance: form.seance || seanceDuJour?._id || null,
        dirigeant: externe ? null : form.dirigeant || null,
        dirigeantExterne: externe ? form.dirigeantExterne.trim() : '',
        choristesPresents: presents, choristesRetard: retard, choristesAbsents: absents, choristesExcuses: excuses
      };
      if (edition) {
        await presenceService.update(id, data);
        toast.success('Liste de présence mise à jour');
        navigate(`/presences/${id}`);
      } else {
        const { data: p } = await presenceService.create(data);
        toast.success('Liste de présence enregistrée');
        navigate(`/presences/${p._id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Enregistrement impossible');
    } finally {
      setLoading(false);
    }
  };

  const nomDuDirigeant = externe ? form.dirigeantExterne : dirigeants.find((d) => d._id === form.dirigeant)?.nom;
  // Feuille vierge à remplir à la main pendant la séance (ou liste cochée en modification)
  const imprimerFeuille = (remplie) => imprimerFeuillePresence({
    date: form.date, type: form.type, titre: form.titre, section: form.section,
    dirigeant: nomDuDirigeant, choristes: concernes,
    statuts: remplie ? Object.fromEntries(concernes.map((c) => [c._id, statutDe(c._id)])) : undefined,
    observations: form.observations
  });

  if (!pret) return <Loader />;

  return (
    <div className="space-y-8">
      <button onClick={() => navigate(-1)} className="back-link"><ArrowLeft size={16} /> Retour</button>

      <PageHeader eyebrow="Présences" title={edition ? 'Modifier la liste de présence' : 'Nouvelle liste de présence'}
        subtitle={edition
          ? 'Corrigez les statuts ou le dirigeant : la modification est enregistrée à votre nom.'
          : 'Tout le monde est marqué présent par défaut : indiquez les retards, les excusés et les absents.'}>
        <button type="button" onClick={() => imprimerFeuille(false)} disabled={!concernes.length} className="btn-secondary" title="Feuille groupée par voix, à cocher à la main pendant la séance"><Printer size={16} /> Feuille vierge</button>
        {edition && <button type="button" onClick={() => imprimerFeuille(true)} className="btn-secondary"><Printer size={16} /> Imprimer la liste</button>}
      </PageHeader>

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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-5 border-t border-navy-700/60">
            <div>
              <label className="label flex items-center gap-1.5"><Mic2 size={13} /> {form.type === 'Culte' ? 'Service dirigé par' : 'Répétition conduite par'}</label>
              <select className="input" value={externe ? EXTERNE : form.dirigeant} onChange={(e) => choisirDirigeant(e.target.value)}>
                <option value="">— Non précisé —</option>
                {dirigeants.map((d) => <option key={d._id} value={d._id}>{d.nom}</option>)}
                <option value={EXTERNE}>Dirigeant invité (hors Chorus)…</option>
              </select>
              {externe && (
                <input className="input mt-2" placeholder="Nom du dirigeant invité" value={form.dirigeantExterne}
                  onChange={(e) => setForm({ ...form, dirigeantExterne: e.target.value })} autoFocus />
              )}
            </div>
            <div className="flex items-end">
              {seanceDuJour ? (
                <p className="text-sm text-cream-300 flex items-start gap-2">
                  <CalendarCheck size={16} className="text-sage-300 shrink-0 mt-0.5" />
                  <span>
                    Rattachée au planning : <strong className="text-cream-50">{seanceDuJour.titre || seanceDuJour.type}</strong>
                    {seanceDuJour.dirigeant
                      ? <> — prévu : {seanceDuJour.dirigeant.nom}{form.dirigeant && form.dirigeant !== idDe(seanceDuJour.dirigeant) && <span className="text-gold-300"> (remplacé)</span>}</>
                      : <span className="text-gold-300"> — aucun dirigeant affecté</span>}
                  </span>
                </p>
              ) : (
                <p className="text-sm text-cream-400">Aucune séance de ce type au planning ce jour-là : la liste sera enregistrée seule.</p>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-6">
            <div className="flex flex-wrap gap-2 text-sm">
              <span className="tag-sage">{pluriel(counts.present + counts.retard, 'présent')}</span>
              {counts.retard > 0 && <span className="tag-coral">dont {pluriel(counts.retard, 'retard')}</span>}
              <span className="tag-gold">{pluriel(counts.excuse, 'excusé')}</span>
              <span className="tag-rose">{pluriel(counts.absent, 'absent')}</span>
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
                  <span className="text-xs text-cream-400">{list.filter((c) => ['present', 'retard'].includes(statutDe(c._id))).length} / {list.length}</span>
                  <button type="button" onClick={() => setAll('present', list)} className="ml-auto text-xs text-cream-400 hover:text-coral-300">Tous présents</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {list.map((c) => {
                    const st = statutDe(c._id);
                    return (
                      <div key={c._id} className={`surface flex items-center gap-3 p-2.5 pl-3 transition-colors ${BORDURE[st] || ''}`}>
                        <div className="avatar w-8 h-8 text-xs">{initiale(c.nom)}</div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-cream-50 truncate">{nomComplet(c)}</p>
                          {(c.instrument || (titre === 'Chorale instrumentale' && c.pupitre)) && (
                            <p className="text-xs text-cream-400 truncate">{c.instrument}{c.pupitre && titre === 'Chorale instrumentale' && <span className={`${pupitreTag[c.pupitre]} ml-1`}>{c.pupitre}</span>}</p>
                          )}
                        </div>
                        <div className="flex gap-1">
                          {BOUTONS.map(([v, l, Icon, actif, survol]) => (
                            <button key={v} type="button" onClick={() => setStatus(c._id, v)} title={l} aria-label={l} aria-pressed={st === v}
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
          <textarea className="input" rows="3" value={form.observations} onChange={(e) => setForm({ ...form, observations: e.target.value })} placeholder="Remarques sur la séance : chants travaillés, points à revoir…" />
        </div>

        <div className="flex gap-3 sticky bottom-4">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1 justify-center">Annuler</button>
          <button type="submit" disabled={loading || !concernes.length} className="btn-primary flex-1 justify-center">
            {loading ? 'Enregistrement…' : edition ? 'Enregistrer les modifications' : `Enregistrer la liste (${concernes.length})`}
          </button>
        </div>
      </form>
    </div>
  );
}
