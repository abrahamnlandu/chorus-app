import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, X, AlertCircle, Clock, Search, Mic2, CalendarCheck, Printer, Plus, GraduationCap } from 'lucide-react';
import { imprimerFeuillePresence } from '../utils/impression';
import toast from 'react-hot-toast';
import { choristeService } from '../services/choristeService';
import { presenceService } from '../services/presenceService';
import { planningService } from '../services/planningService';
import { userService } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/ui';
import Loader from '../components/Loader';
import { estDirigeant } from '../utils/roles';
import { sectionsPointage } from '../utils/permissions';
import {
  initiale, nomComplet, isoJour, sectionsDe, FONCTIONS_DIRIGEANTS, groupesAppel, apprenantSeulement, estRepetition
} from '../theme';

const NOMS_JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

// Type de séance attendu selon le jour : répétition le mardi et le samedi, culte mercredi, jeudi et dimanche
const typeDuJour = (iso) => {
  const j = new Date(`${iso}T12:00:00`).getDay();
  return [2, 6].includes(j) ? 'Répétition' : [3, 4, 0].includes(j) ? 'Culte' : 'Répétition';
};
const titreDuJour = (iso, type) => `${type === 'Culte' ? 'Culte' : 'Répétition'} du ${NOMS_JOURS[new Date(`${iso}T12:00:00`).getDay()]}`;
const idDe = (v) => (v && typeof v === 'object' ? v._id : v) || '';
/** Les dirigeants ne sont pas pointés : seuls ceux qui ont conduit la séance sont notés */
const estFicheDirigeant = (c) => FONCTIONS_DIRIGEANTS.includes(c.fonction);

const BOUTONS = [
  ['present', 'Présent', Check, 'bg-sage-400 text-navy-950', 'hover:text-sage-300 hover:bg-sage-400/10'],
  ['retard', 'En retard', Clock, 'bg-coral-400 text-navy-950', 'hover:text-coral-300 hover:bg-coral-400/10'],
  ['excuse', 'Excusé', AlertCircle, 'bg-gold-400 text-navy-950', 'hover:text-gold-300 hover:bg-gold-400/10'],
  ['absent', 'Absent', X, 'bg-rose-400 text-navy-950', 'hover:text-rose-300 hover:bg-rose-400/10']
];
const BORDURE = { absent: 'border-rose-400/30', excuse: 'border-gold-400/30', retard: 'border-coral-400/30' };
const LIBELLES_SECTION = { 'Toute la chorale': 'Les deux chorales', Voix: 'Chorale voix', Instrumentale: 'Chorale instrumentale' };

export default function PresenceForm() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { id } = useParams();
  const edition = !!id;
  const [params] = useSearchParams();
  const seanceParam = params.get('seance') || '';
  const dateInit = params.get('date') || isoJour();
  const typeInit = params.get('type') || typeDuJour(dateInit);
  const permises = sectionsPointage(user);
  const [choristes, setChoristes] = useState([]);
  const [dirigeants, setDirigeants] = useState([]);
  const [seances, setSeances] = useState([]);
  const [form, setForm] = useState({
    date: dateInit, type: typeInit, section: permises.length === 1 ? permises[0] : 'Voix',
    titre: titreDuJour(dateInit, typeInit), observations: '', seance: seanceParam,
    dirigeants: [], dirigeantsExternes: [], apprenants: false
  });
  const [invite, setInvite] = useState('');
  const [dirigeantsChoisis, setDirigeantsChoisis] = useState(false);
  const [titreModifie, setTitreModifie] = useState(false);
  const [statuses, setStatuses] = useState({});
  const [q, setQ] = useState('');
  const [pret, setPret] = useState(false);
  const [loading, setLoading] = useState(false);

  // Chargement : membres actifs, dirigeants, et la liste existante en modification
  useEffect(() => {
    Promise.all([
      choristeService.appel({ seance: seanceParam || undefined }),
      userService.equipe().catch(() => ({ data: [] })),
      edition ? presenceService.getOne(id) : Promise.resolve(null)
    ]).then(([{ data: liste }, { data: equipe }, existante]) => {
      setDirigeants(equipe.filter(estDirigeant));
      const init = {};
      let tous = liste.filter((c) => !estFicheDirigeant(c));
      if (existante) {
        const p = existante.data;
        const marquer = (l, st) => (l || []).forEach((c) => { init[idDe(c)] = st; });
        marquer(p.choristesPresents, 'present');
        marquer(p.choristesRetard, 'retard');
        marquer(p.choristesAbsents, 'absent');
        marquer(p.choristesExcuses, 'excuse');
        // Les membres pointés devenus inactifs restent dans la liste
        const connus = new Set(tous.map((c) => c._id));
        const anciens = [...(p.choristesPresents || []), ...(p.choristesAbsents || []), ...(p.choristesExcuses || [])]
          .filter((c) => typeof c === 'object' && !connus.has(c._id) && !estFicheDirigeant(c));
        tous = [...tous, ...anciens.filter((c, i, a) => a.findIndex((x) => x._id === c._id) === i)];
        setForm({
          date: p.date.slice(0, 10), type: p.type, section: p.section || 'Voix',
          titre: p.titre || '', observations: p.observations || '', seance: idDe(p.seance),
          dirigeants: (p.dirigeants || []).map(idDe), dirigeantsExternes: p.dirigeantsExternes || [],
          // Anciennes listes : les apprenants déjà pointés y restent
          apprenants: !!p.apprenants || tous.some((c) => init[c._id] && apprenantSeulement(c, p.section || 'Voix'))
        });
        setDirigeantsChoisis(true);
        setTitreModifie(true);
      } else {
        tous.forEach((c) => { init[c._id] = 'present'; });
      }
      setChoristes(tous);
      setStatuses(init);
      setPret(true);
    }).catch((err) => {
      toast.error(err.response?.data?.message || 'Chargement impossible');
      setPret(true);
    });
  }, [id, edition, seanceParam]);

  // Séances du planning ce jour-là, pour rattacher la liste et reprendre ses dirigeants
  useEffect(() => {
    if (!form.date) return;
    planningService.getAll({ debut: form.date, fin: form.date })
      .then(({ data }) => setSeances(data.filter((s) => s.statut !== 'Annulée')))
      .catch(() => setSeances([]));
  }, [form.date]);

  const seanceDuJour = useMemo(() => {
    if (form.seance) return seances.find((s) => s._id === form.seance);
    return seances.find((s) => s.type === form.type && s.section === form.section);
  }, [seances, form.seance, form.type, form.section]);
  const jeSuisPointeur = !!seanceDuJour && idDe(seanceDuJour.pointeur) === (user?._id || user?.id);

  // La chorale pointée est celle de la séance ; les dirigeants proposés sont ceux du planning
  useEffect(() => {
    if (!seanceDuJour) return;
    setForm((f) => ({
      ...f,
      section: edition ? f.section : seanceDuJour.section,
      type: edition ? f.type : seanceDuJour.type,
      titre: titreModifie ? f.titre : seanceDuJour.titre || f.titre,
      apprenants: edition ? f.apprenants : !!seanceDuJour.apprenants,
      dirigeants: dirigeantsChoisis ? f.dirigeants
        : [seanceDuJour.dirigeant, ...(seanceDuJour.codirigeants || []).map((c) => c.user)].filter(Boolean).map(idDe)
    }));
  }, [seanceDuJour]); // eslint-disable-line react-hooks/exhaustive-deps

  const changerDate = (date) => {
    const type = typeDuJour(date);
    setForm((f) => ({ ...f, date, type, seance: '', titre: titreModifie ? f.titre : titreDuJour(date, type) }));
  };
  const changerType = (type) => setForm((f) => ({ ...f, type, seance: '', titre: titreModifie ? f.titre : titreDuJour(f.date, type) }));
  const basculerDirigeant = (did) => {
    setDirigeantsChoisis(true);
    setForm((f) => ({ ...f, dirigeants: f.dirigeants.includes(did) ? f.dirigeants.filter((x) => x !== did) : [...f.dirigeants, did] }));
  };
  const ajouterInvite = () => {
    const n = invite.trim();
    if (!n) return;
    setDirigeantsChoisis(true);
    setForm((f) => ({ ...f, dirigeantsExternes: [...new Set([...f.dirigeantsExternes, n])] }));
    setInvite('');
  };

  // Les apprenants ne prennent part à une répétition que s'ils y sont appelés
  const repetition = estRepetition(form.type);
  const apprenantsSection = useMemo(() => choristes.filter((c) => apprenantSeulement(c, form.section)), [choristes, form.section]);
  const concernes = useMemo(() => choristes.filter((c) =>
    (form.section === 'Toute la chorale' || sectionsDe(c).includes(form.section))
    && (!repetition || form.apprenants || !apprenantSeulement(c, form.section))
  ), [choristes, form.section, repetition, form.apprenants]);

  const groupes = useMemo(() => {
    const filtre = (c) => !q || nomComplet(c).toLowerCase().includes(q.toLowerCase());
    return groupesAppel(concernes.filter(filtre), form.section);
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

  const nomsDirigeants = [...form.dirigeants.map((d) => dirigeants.find((x) => x._id === d)?.nom).filter(Boolean), ...form.dirigeantsExternes];
  // Feuille vierge à remplir à la main pendant la séance (ou liste cochée en modification)
  const imprimerFeuille = (remplie) => imprimerFeuillePresence({
    date: form.date, type: form.type, titre: form.titre, section: form.section,
    dirigeant: nomsDirigeants.join(', '), choristes: concernes,
    statuts: remplie ? Object.fromEntries(concernes.map((c) => [c._id, statutDe(c._id)])) : undefined,
    observations: form.observations
  });

  // Chorales que l'on peut choisir : celles confiées, ou celle de la séance pour un pointeur désigné
  const sectionsChoix = jeSuisPointeur ? [seanceDuJour.section]
    : [...(permises.length === 2 ? ['Voix', 'Instrumentale', 'Toute la chorale'] : permises)];
  if (!sectionsChoix.includes(form.section)) sectionsChoix.push(form.section);
  const verrouillee = !!seanceDuJour && !edition;

  if (!pret) return <Loader />;

  return (
    <div className="space-y-8">
      <button onClick={() => navigate(-1)} className="back-link"><ArrowLeft size={16} /> Retour</button>

      <PageHeader eyebrow="Présences" title={edition ? 'Modifier la liste de présence' : 'Nouvelle liste de présence'}
        subtitle={edition
          ? 'Corrigez les statuts ou les dirigeants : la modification est enregistrée à votre nom.'
          : 'Tout le monde est marqué présent par défaut : indiquez les retards, les excusés et les absents. Les dirigeants ne sont pas pointés.'}>
        <button type="button" onClick={() => imprimerFeuille(false)} disabled={!concernes.length} className="btn-secondary" title="Feuille groupée par voix ou par instrument, à cocher à la main"><Printer size={16} /> Feuille vierge</button>
        {edition && <button type="button" onClick={() => imprimerFeuille(true)} className="btn-secondary"><Printer size={16} /> Imprimer la liste</button>}
      </PageHeader>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="label">Date *</label>
              <input type="date" className="input" value={form.date} onChange={(e) => changerDate(e.target.value)} required disabled={!!seanceParam && !edition} />
            </div>
            <div>
              <label className="label">Séance *</label>
              <select className="input" value={form.type} onChange={(e) => changerType(e.target.value)} disabled={verrouillee}>
                <option>Répétition</option>
                <option>Culte</option>
                <option>Répétition générale</option>
                <option>Autre</option>
              </select>
            </div>
            <div>
              <label className="label">Chorale pointée</label>
              <select className="input" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value, seance: '' })} disabled={verrouillee}>
                {sectionsChoix.map((s) => <option key={s} value={s}>{LIBELLES_SECTION[s]}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Intitulé</label>
              <input className="input" value={form.titre} onChange={(e) => { setTitreModifie(true); setForm({ ...form, titre: e.target.value }); }} />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-5 border-t border-navy-700/60">
            <div>
              <label className="label flex items-center gap-1.5"><Mic2 size={13} /> {form.type === 'Culte' ? 'Service dirigé par' : 'Répétition conduite par'} ({nomsDirigeants.length})</label>
              <div className="flex flex-wrap gap-1.5">
                {dirigeants.map((d) => (
                  <button type="button" key={d._id} onClick={() => basculerDirigeant(d._id)}
                    className={form.dirigeants.includes(d._id) ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}>
                    {form.dirigeants.includes(d._id) && <Check size={12} />} {d.nom}
                  </button>
                ))}
                {form.dirigeantsExternes.map((n) => (
                  <button type="button" key={n} className="btn-primary btn-sm" title="Retirer"
                    onClick={() => setForm((f) => ({ ...f, dirigeantsExternes: f.dirigeantsExternes.filter((x) => x !== n) }))}>
                    {n} (invité) <X size={12} />
                  </button>
                ))}
              </div>
              <div className="flex gap-2 mt-2">
                <input className="input py-1.5 text-sm" placeholder="Dirigeant invité (hors Chorus)" value={invite}
                  onChange={(e) => setInvite(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); ajouterInvite(); } }} />
                <button type="button" onClick={ajouterInvite} className="btn-secondary btn-sm"><Plus size={14} /> Ajouter</button>
              </div>
              <p className="hint">Cochez tous ceux qui ont conduit : plusieurs dirigeants peuvent se partager une séance.</p>
            </div>
            <div className="flex items-end">
              {seanceDuJour ? (
                <p className="text-sm text-cream-300 flex items-start gap-2">
                  <CalendarCheck size={16} className="text-sage-300 shrink-0 mt-0.5" />
                  <span>
                    Rattachée au planning : <strong className="text-cream-50">{seanceDuJour.titre || seanceDuJour.type}</strong>
                    {seanceDuJour.dirigeant
                      ? <> — prévu : {[seanceDuJour.dirigeant, ...(seanceDuJour.codirigeants || []).map((c) => c.user)].filter(Boolean).map((d) => d.nom).join(', ')}</>
                      : <span className="text-gold-300"> — aucun dirigeant affecté</span>}
                  </span>
                </p>
              ) : (
                <p className="text-sm text-cream-400">Aucune séance de ce type au planning ce jour-là pour cette chorale : la liste sera enregistrée seule.</p>
              )}
            </div>
          </div>
        </div>

        {repetition && apprenantsSection.length > 0 && (
          <label className="card flex items-start gap-3 cursor-pointer py-4">
            <input type="checkbox" className="mt-1 accent-coral-500" checked={form.apprenants} onChange={(e) => setForm({ ...form, apprenants: e.target.checked })} />
            <span className="text-sm">
              <span className="font-semibold text-cream-50 flex items-center gap-2"><GraduationCap size={16} className="text-gold-300" /> Les apprenants sont appelés à cette répétition</span>
              <span className="text-cream-400">
                {form.apprenants
                  ? `Les ${apprenantsSection.length} apprenant${apprenantsSection.length > 1 ? 's' : ''} figurent à la fin de la liste.`
                  : `Sinon ils ne prennent pas part aux répétitions : ${apprenantsSection.length} apprenant${apprenantsSection.length > 1 ? 's' : ''} hors de la liste.`}
              </span>
            </span>
          </label>
        )}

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
              <input className="input py-2 pl-10" placeholder="Trouver un membre…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setAll('present')} className="btn-secondary btn-sm">Tous présents</button>
              <button type="button" onClick={() => setAll('absent')} className="btn-secondary btn-sm">Tous absents</button>
            </div>
          </div>

          {concernes.length === 0 && <p className="text-center text-cream-400 py-8">Aucun membre actif dans cette chorale.</p>}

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
                        <div className="avatar w-8 h-8 text-xs">{initiale(c.prenom || c.nom)}</div>
                        <p className="flex-1 min-w-0 text-sm font-semibold text-cream-50 truncate">{nomComplet(c)}</p>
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
