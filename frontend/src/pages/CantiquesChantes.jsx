import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Music2, Mic2, Send, Pencil, Trash2, Plus, X, ChevronUp, ChevronDown, Search, FileText, Printer, CalendarClock, Guitar, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { planningService } from '../services/planningService';
import { chantService } from '../services/chantService';
import { userService } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { useActivite } from '../context/ActiviteContext';
import { PageHeader, EmptyState } from '../components/ui';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import PartageTexte from '../components/PartageTexte';
import { peut, estDirigeant, choralesDeUser, LIBELLE_CHORALE } from '../utils/roles';
import { sectionsPartitions } from '../utils/permissions';
import { typeTag, formatDate, nomComplet } from '../theme';
import { imprimer } from '../utils/impression';

const EXTERNE = '__externe__';
const idDe = (v) => (v && typeof v === 'object' ? v._id : v) || '';
const titreSeance = (s) => `${s.titre || s.type} — ${formatDate(s.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`;
/** Cantique du répertoire : le titre, puis son numéro en dernière position (« Que devient mon enfant ce soir 237 ») */
const libelleChant = (c) => [c.titre, c.numero].filter(Boolean).join(' ');
/** « Cantiques chantés » pour la chorale voix, « Cantiques joués » pour l'instrumentale */
const motCantiques = (section) => (section === 'Instrumentale' ? 'Cantiques joués' : 'Cantiques chantés');

const libelleMorceau = (m) => (m.chant ? libelleChant(m.chant) : m.titre);
/** « Fr. Prénom Nom » d'après la fiche liée au compte, sinon le nom du compte */
const nomDirigeant = (u) => (u?.choristeId?.nom ? nomComplet(u.choristeId) : u?.nom || '');
const dirigeantMorceau = (m) => (m.dirigeant ? nomDirigeant(m.dirigeant) : m.dirigeantExterne || '');
/** Tous ceux qui ont dirigé la séance */
const dirigeantsCR = (cr) => {
  const noms = [...(cr?.dirigeants || []).map(nomDirigeant), ...(cr?.dirigeantsExternes || [])].filter(Boolean);
  (cr?.morceaux || []).forEach((m) => { const n = dirigeantMorceau(m); if (n && !noms.includes(n)) noms.push(n); });
  return noms;
};
const lignesCR = (cr) => (cr?.morceaux || []).map((m) => `${libelleMorceau(m)} ${dirigeantMorceau(m)}`);
/**
 * Cantiques regroupés par dirigeant, dans l'ordre de passage : [[dirigeant, morceaux]].
 * Chaque dirigeant a sa propre numérotation ; le nom n'est plus répété à côté de chaque cantique.
 */
const groupesCR = (cr) => {
  const tous = dirigeantsCR(cr);
  const seul = tous.length === 1 ? tous[0] : '';
  const groupes = new Map();
  (cr?.morceaux || []).forEach((m) => {
    const qui = dirigeantMorceau(m) || seul;
    if (!groupes.has(qui)) groupes.set(qui, []);
    groupes.get(qui).push(m);
  });
  return [...groupes].sort(([a], [b]) => Number(!a) - Number(!b));
};
const enteteGroupe = (qui, nb) => (qui ? `Dirigé par ${qui}` : nb > 1 ? 'Dirigeant non précisé' : '');

/** Même règle que le serveur : dirigeants, gestionnaire des partitions de cette chorale, ou membre désigné */
function publieSeance(user, s) {
  const moi = user?._id || user?.id;
  if (idDe(s.publieur) === moi) return true;
  if (!peut(user, 'seances.publier')) return false;
  if (estDirigeant(user) || user?.role === 'admin') return true;
  const gerees = sectionsPartitions(user);
  return s.section === 'Toute la chorale' ? gerees.length > 0 : gerees.includes(s.section);
}

/** Publication : les cantiques dans l'ordre, chacun avec le dirigeant qui l'a conduit */
function FormCompteRendu({ seance, onClose, onPublie }) {
  const cr = seance.compteRendu?.publieLe ? seance.compteRendu : null;
  const instru = seance.section === 'Instrumentale';
  const [repertoire, setRepertoire] = useState([]);
  const [dirigeants, setDirigeants] = useState([]);
  // Dirigeants de la séance : publiés, sinon ceux de la liste de présence, sinon ceux du planning
  const [qui, setQui] = useState(() => {
    if (cr) return (cr.dirigeants || []).map(idDe);
    if (seance.dirigeantsPresence?.length || seance.dirigeantsExternesPresence?.length) return seance.dirigeantsPresence.map(idDe);
    return [seance.dirigeant, ...(seance.codirigeants || []).map((c) => c.user)].filter(Boolean).map(idDe);
  });
  const [invites, setInvites] = useState(() => (cr ? cr.dirigeantsExternes || [] : seance.dirigeantsExternesPresence || []));
  const [invite, setInvite] = useState('');
  const [morceaux, setMorceaux] = useState(() => (cr
    ? cr.morceaux.map((m) => ({ chant: m.chant, titre: m.titre || '', dirigeant: m.dirigeant ? idDe(m.dirigeant) : m.dirigeantExterne ? `${EXTERNE}${m.dirigeantExterne}` : '' }))
    : (seance.chants || []).map((c) => ({ chant: c, titre: '', dirigeant: '' }))));
  const [libre, setLibre] = useState('');
  const [remarques, setRemarques] = useState(cr?.remarques || '');
  const [q, setQ] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    chantService.getAll().then(({ data }) => setRepertoire(data)).catch(() => {});
    userService.equipe().then(({ data }) => setDirigeants(data.filter(estDirigeant))).catch(() => {});
  }, []);

  const resultats = useMemo(() => {
    if (!q.trim()) return [];
    const t = q.trim().toLowerCase();
    return repertoire
      .filter((c) => !morceaux.some((m) => idDe(m.chant) === c._id))
      .filter((c) => `${c.numero || ''} ${c.titre}`.toLowerCase().includes(t))
      .slice(0, 8);
  }, [q, repertoire, morceaux]);

  // Choix de dirigeant pour chaque cantique : ceux de la séance (comptes et invités)
  const choixDirigeants = [
    ...dirigeants.filter((d) => qui.includes(d._id)).map((d) => [d._id, d.nom]),
    ...invites.map((n) => [`${EXTERNE}${n}`, `${n} (invité)`])
  ];
  const parDefaut = choixDirigeants.length === 1 ? choixDirigeants[0][0] : '';

  const ajouter = (c) => { setMorceaux((l) => [...l, { chant: c, titre: '', dirigeant: parDefaut }]); setQ(''); };
  const ajouterLibre = () => {
    const t = libre.trim();
    if (!t) return;
    setMorceaux((l) => [...l, { chant: null, titre: t, dirigeant: parDefaut }]);
    setLibre('');
  };
  const deplacer = (i, d) => setMorceaux((l) => {
    const n = [...l];
    [n[i], n[i + d]] = [n[i + d], n[i]];
    return n;
  });
  const changer = (i, v) => setMorceaux((l) => l.map((m, j) => (j === i ? { ...m, dirigeant: v } : m)));
  const basculer = (id) => setQui((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const ajouterInvite = () => {
    const n = invite.trim();
    if (n) setInvites((l) => [...new Set([...l, n])]);
    setInvite('');
  };

  const publier = async (e) => {
    e.preventDefault();
    if (!morceaux.length) return toast.error('Indiquez au moins un cantique');
    setEnvoi(true);
    try {
      await planningService.publierCompteRendu(seance._id, {
        morceaux: morceaux.map((m) => ({
          chant: m.chant ? idDe(m.chant) : null,
          titre: m.chant ? '' : m.titre,
          dirigeant: m.dirigeant && !m.dirigeant.startsWith(EXTERNE) ? m.dirigeant : null,
          dirigeantExterne: m.dirigeant?.startsWith(EXTERNE) ? m.dirigeant.slice(EXTERNE.length) : ''
        })),
        dirigeants: qui,
        dirigeantsExternes: invites,
        remarques
      });
      toast.success(cr ? 'Liste mise à jour' : `Liste publiée : elle est annoncée dans la discussion de la ${instru ? 'chorale instrumentale' : 'chorale'}`);
      onPublie();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Publication impossible');
    } finally { setEnvoi(false); }
  };

  const mot = motCantiques(seance.section);
  return (
    <Modal title={`${cr ? 'Modifier' : 'Publier'} les ${mot.toLowerCase()}`} onClose={onClose} size="max-w-2xl">
      <form onSubmit={publier} className="p-6 space-y-5">
        <div className="surface p-3 flex items-center gap-3">
          <span className={typeTag[seance.type] || 'tag-muted'}>{seance.type}</span>
          <p className="text-sm font-semibold text-cream-50 first-letter:uppercase">{titreSeance(seance)}</p>
          {instru && <span className="tag-sky ml-auto"><Guitar size={11} /> Instrumentale</span>}
        </div>

        <div>
          <label className="label flex items-center gap-1.5"><Mic2 size={13} /> {seance.type === 'Culte' ? 'Service dirigé par' : 'Répétition conduite par'} ({qui.length + invites.length})</label>
          <div className="flex flex-wrap gap-1.5">
            {dirigeants.map((d) => (
              <button type="button" key={d._id} onClick={() => basculer(d._id)} className={qui.includes(d._id) ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}>
                {qui.includes(d._id) && <Check size={12} />} {d.nom}
              </button>
            ))}
            {invites.map((n) => (
              <button type="button" key={n} onClick={() => setInvites((l) => l.filter((x) => x !== n))} className="btn-primary btn-sm" title="Retirer">
                {n} (invité) <X size={12} />
              </button>
            ))}
          </div>
          <div className="flex gap-2 mt-2">
            <input className="input py-1.5 text-sm" placeholder="Dirigeant invité (hors Chorus)" value={invite}
              onChange={(e) => setInvite(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); ajouterInvite(); } }} />
            <button type="button" onClick={ajouterInvite} className="btn-secondary btn-sm"><Plus size={14} /> Ajouter</button>
          </div>
        </div>

        <div>
          <label className="label">{mot}, dans l'ordre, avec le dirigeant de chacun</label>
          {morceaux.length === 0 && <p className="text-sm text-cream-400 mb-2">Aucun cantique pour l'instant : cherchez-les dans le répertoire ci-dessous.</p>}
          <ol className="space-y-1.5 mb-3">
            {morceaux.map((m, i) => (
              <li key={`${idDe(m.chant) || m.titre}-${i}`} className="surface flex flex-wrap items-center gap-2 p-2 pl-3">
                <span className="text-xs text-cream-400 w-5 text-right tabular-nums">{i + 1}.</span>
                <span className="flex-1 min-w-[10rem] text-sm text-cream-50 truncate">
                  {libelleMorceau(m)}{!m.chant && <span className="text-xs text-cream-400"> (hors répertoire)</span>}
                </span>
                <select className="input py-1 text-sm w-auto max-w-[180px]" value={m.dirigeant} onChange={(e) => changer(i, e.target.value)} aria-label="Dirigé par">
                  <option value="">Dirigé par…</option>
                  {choixDirigeants.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <button type="button" onClick={() => deplacer(i, -1)} disabled={i === 0} className="icon-btn p-1 disabled:opacity-30" aria-label="Monter"><ChevronUp size={15} /></button>
                <button type="button" onClick={() => deplacer(i, 1)} disabled={i === morceaux.length - 1} className="icon-btn p-1 disabled:opacity-30" aria-label="Descendre"><ChevronDown size={15} /></button>
                <button type="button" onClick={() => setMorceaux((l) => l.filter((_, j) => j !== i))} className="icon-btn-danger p-1" aria-label="Retirer"><X size={15} /></button>
              </li>
            ))}
          </ol>
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
            <input className="input pl-10" placeholder="Ajouter un cantique du répertoire (titre ou numéro)…" value={q} onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (resultats[0]) ajouter(resultats[0]); } }} />
            {resultats.length > 0 && (
              <div className="absolute z-10 left-0 right-0 mt-1 rounded-lg border border-navy-700 bg-navy-900 shadow-xl overflow-hidden">
                {resultats.map((c) => (
                  <button type="button" key={c._id} onClick={() => ajouter(c)} className="w-full text-left px-3 py-2 text-sm text-cream-100 hover:bg-navy-800 flex items-center gap-2">
                    <Plus size={13} className="text-coral-300" /> {libelleChant(c)}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-2 mt-2">
            <input className="input py-1.5 text-sm" placeholder="Cantique hors répertoire" value={libre}
              onChange={(e) => setLibre(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); ajouterLibre(); } }} />
            <button type="button" onClick={ajouterLibre} className="btn-secondary btn-sm"><Plus size={14} /> Ajouter</button>
          </div>
        </div>

        <div>
          <label className="label">Remarques</label>
          <textarea className="input" rows={2} value={remarques} onChange={(e) => setRemarques(e.target.value)} placeholder="Ex. chant d'offrande repris deux fois, nouveau cantique appris…" />
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Annuler</button>
          <button type="submit" disabled={envoi} className="btn-primary flex-1 justify-center"><Send size={16} /> {envoi ? 'Publication…' : cr ? 'Mettre à jour' : 'Publier'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function CantiquesChantes() {
  const { user } = useAuth();
  const { rafraichir } = useActivite();
  const [params] = useSearchParams();
  const chorales = choralesDeUser(user);
  const [chorale, setChorale] = useState(chorales.includes(params.get('chorale')) ? params.get('chorale') : chorales[0]);
  const [data, setData] = useState(null);
  const [type, setType] = useState('');
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);
  const [texte, setTexte] = useState(null);
  const mot = motCantiques(chorale);

  const charger = useCallback(() => {
    planningService.comptesRendus({ limite: 100, chorale }).then(({ data: d }) => setData(d)).catch(() => setData({ publies: [] }));
  }, [chorale]);
  useEffect(() => { setData(null); charger(); }, [charger]);

  const visibles = useMemo(() => (data?.publies || []).filter((s) => {
    if (type && s.type !== type) return false;
    if (!q.trim()) return true;
    const t = q.trim().toLowerCase();
    return lignesCR(s.compteRendu).some((c) => c.toLowerCase().includes(t)) || dirigeantsCR(s.compteRendu).join(' ').toLowerCase().includes(t);
  }), [data, type, q]);

  const retirer = async (s) => {
    if (!confirm(`Retirer la liste des ${motCantiques(s.section).toLowerCase()} de la ${s.titre || s.type} ?`)) return;
    try { await planningService.retirerCompteRendu(s._id); toast.success('Liste retirée'); charger(); rafraichir(); }
    catch (err) { toast.error(err.response?.data?.message || 'Action impossible'); }
  };

  // Texte à partager : le titre, puis pour chaque dirigeant « Dirigé par Fr. … » et ses cantiques numérotés
  const texteSeance = (s) => {
    const groupes = groupesCR(s.compteRendu);
    const parties = [`*${motCantiques(s.section)} — ${titreSeance(s)}*`, ...groupes.map(([qui, l]) => {
      const entete = enteteGroupe(qui, groupes.length);
      return `${entete ? `${entete}\n` : ''}${l.map((m, i) => `${i + 1}. ${libelleMorceau(m)}`).join('\n')}`;
    })];
    if (s.compteRendu.remarques) parties.push(s.compteRendu.remarques);
    return parties.join('\n\n');
  };

  const imprimerTout = () => imprimer({
    titre: mot,
    sousTitre: `${LIBELLE_CHORALE[chorale]} · ${visibles.length} séance${visibles.length > 1 ? 's' : ''}${type ? ` · ${type === 'Culte' ? 'cultes' : 'répétitions'}` : ''}`,
    colonnes: [{ label: 'Cantique' }],
    numerotationParBloc: true,
    // Un bloc par dirigeant : ses cantiques, numérotés à partir de 1
    blocs: visibles.flatMap((s) => {
      const groupes = groupesCR(s.compteRendu);
      return groupes.map(([qui, l], i) => ({
        titre: i === 0 ? titreSeance(s) : enteteGroupe(qui, groupes.length),
        detail: i === 0 ? enteteGroupe(qui, groupes.length) : '',
        lignes: l.map((m) => [libelleMorceau(m)])
      }));
    })
  });

  const aPublier = data?.aPublier || [];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Musique"
        title={chorales.length > 1 ? 'Cantiques chantés et joués' : mot}
        subtitle="Après chaque répétition et chaque culte, un dirigeant, le gestionnaire des partitions ou le membre désigné publie les cantiques et qui les a dirigés."
      >
        <button onClick={imprimerTout} disabled={!visibles.length} className="btn-secondary"><Printer size={16} /> Imprimer / PDF</button>
      </PageHeader>

      {chorales.length > 1 && (
        <div className="segmented">
          {chorales.map((c) => (
            <button key={c} onClick={() => setChorale(c)} className={`segment ${chorale === c ? 'segment-active' : ''}`}>
              {c === 'Voix' ? <Mic2 size={14} /> : <Guitar size={14} />} {motCantiques(c)}
            </button>
          ))}
        </div>
      )}

      {data === null ? <Loader /> : (<>
        {aPublier.length > 0 && (
          <section className="card border-gold-400/30">
            <div className="flex items-center gap-3 mb-4">
              <div className="tile-gold w-9 h-9"><CalendarClock size={16} /></div>
              <div>
                <h2 className="section-title">À publier</h2>
                <p className="text-xs text-cream-400">Séances des trois dernières semaines sans liste de cantiques</p>
              </div>
            </div>
            <ul className="divide-y divide-navy-800">
              {aPublier.map((s) => {
                const notes = [...(s.dirigeantsPresence || []).map((d) => d.nom), ...(s.dirigeantsExternesPresence || [])];
                const prevus = [s.dirigeant, ...(s.codirigeants || []).map((c) => c.user)].filter(Boolean).map((d) => d.nom);
                return (
                  <li key={s._id} className="flex flex-wrap items-center gap-3 py-3">
                    <span className={typeTag[s.type] || 'tag-muted'}>{s.type}</span>
                    <div className="flex-1 min-w-[12rem]">
                      <p className="text-sm font-semibold text-cream-50 first-letter:uppercase">{titreSeance(s)}</p>
                      <p className="text-xs text-cream-400">
                        {notes.length ? `Dirigée par ${notes.join(', ')} (liste de présence)` : prevus.length ? `Prévu : ${prevus.join(', ')}` : 'Dirigeant non affecté'}
                        {s.chants?.length > 0 && ` · ${s.chants.length} cantique${s.chants.length > 1 ? 's' : ''} prévu${s.chants.length > 1 ? 's' : ''}`}
                        {s.publieur && ` · confiée à ${s.publieur.nom}`}
                      </p>
                    </div>
                    <button onClick={() => setForm(s)} className="btn-primary btn-sm"><Send size={14} /> Publier</button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="segmented">
            {[['', 'Tout'], ['Culte', 'Cultes'], ['Répétition', 'Répétitions']].map(([v, l]) => (
              <button key={l} onClick={() => setType(v)} className={`segment ${type === v ? 'segment-active' : ''}`}>{l}</button>
            ))}
          </div>
          <div className="relative sm:ml-auto sm:w-72">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
            <input className="input py-2 pl-10" placeholder="Chercher un cantique ou un dirigeant…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>

        {visibles.length === 0 ? (
          <EmptyState icon={Music2} title="Aucune liste publiée"
            text={`Après une répétition ou un culte, les ${mot.toLowerCase()} apparaîtront ici.`} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {visibles.map((s) => {
              const cr = s.compteRendu;
              const gere = publieSeance(user, s);
              const qui = dirigeantsCR(cr);
              return (
                <article key={s._id} className="card flex flex-col">
                  <div className="flex items-start gap-3">
                    <span className={typeTag[s.type] || 'tag-muted'}>{s.type}</span>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-cream-50">{s.titre || s.type}</h3>
                      <p className="text-xs text-cream-400 capitalize">{formatDate(s.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    </div>
                  </div>
                  <div className="flex-1">
                    {!qui.length && <p className="mt-3 text-sm text-cream-400 flex items-center gap-2"><Mic2 size={14} className="text-coral-300 shrink-0" /> Dirigeant non précisé</p>}
                    {groupesCR(cr).map(([nom, l], g, tous) => (
                      <div key={nom || g} className="mt-3">
                        {enteteGroupe(nom, tous.length) && (
                          <p className="text-sm text-cream-200 flex items-center gap-2">
                            <Mic2 size={14} className="text-coral-300 shrink-0" />
                            {nom ? <span>Dirigé par <strong className="text-cream-50">{nom}</strong></span> : <span className="text-cream-400">Dirigeant non précisé</span>}
                          </p>
                        )}
                        <ol className="mt-2 space-y-1.5">
                          {l.map((m, i) => (
                            <li key={i} className="flex gap-2 text-sm">
                              <span className="text-cream-400 w-5 text-right tabular-nums">{i + 1}.</span>
                              <span className="flex-1 min-w-0">
                                {m.chant ? <Link to={`/chants/${m.chant._id}`} className="text-cream-100 hover:text-coral-300">{libelleChant(m.chant)}</Link>
                                  : <span className="text-cream-100">{m.titre} <span className="text-xs text-cream-400">(hors répertoire)</span></span>}
                              </span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    ))}
                  </div>
                  {cr.remarques && <p className="mt-3 text-sm text-cream-300 italic whitespace-pre-line">{cr.remarques}</p>}
                  <div className="mt-4 pt-3 border-t border-navy-800 flex items-center gap-2">
                    <p className="text-xs text-cream-400 flex-1">Publié par {cr.publiePar?.nom || '—'}</p>
                    <button onClick={() => setTexte(s)} className="icon-btn" title="Exporter en texte (WhatsApp, email)"><FileText size={15} /></button>
                    {gere && <button onClick={() => setForm(s)} className="icon-btn" title="Modifier"><Pencil size={15} /></button>}
                    {gere && <button onClick={() => retirer(s)} className="icon-btn-danger" title="Retirer"><Trash2 size={15} /></button>}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </>)}

      {form && <FormCompteRendu seance={form} onClose={() => setForm(null)} onPublie={() => { setForm(null); charger(); rafraichir(); }} />}
      {texte && <PartageTexte titre={`${motCantiques(texte.section)} — ${texte.titre || texte.type}`} texte={texteSeance(texte)} onClose={() => setTexte(null)} />}
    </div>
  );
}
