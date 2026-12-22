import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Library, Search, Plus, Pencil, Trash2, BookOpen, AlertCircle, Archive, MapPin, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { chantService } from '../services/chantService';
import { recueilService } from '../services/recueilService';
import { useAuth } from '../context/AuthContext';
import { peut, LIBELLE_CHORALE } from '../utils/roles';
import { sectionsPartitions } from '../utils/permissions';
import { PageHeader, EmptyState } from '../components/ui';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import PartitionForm, { PartitionLigne } from '../components/PartitionForm';
import { FORMATS, FORMATS_DETAIL, formatTag } from '../theme';

const LIBRE = 'Partition libre';
const SANS = 'Sans partition';

/** Clé de tri « naturelle » : 2 avant 10 */
const compareNumero = (a, b) => String(a || '').localeCompare(String(b || ''), 'fr', { numeric: true });

export default function Partitheque() {
  const { user } = useAuth();
  const gestionRecueils = peut(user, 'recueils.gerer');
  const [donnees, setDonnees] = useState(null);
  const [recueils, setRecueils] = useState([]);
  const [onglet, setOnglet] = useState('Tous');
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);       // { chantId, chantTitre, partition? }
  const [choixChant, setChoixChant] = useState(false);
  const [recueilEdite, setRecueilEdite] = useState(null);
  // Classement de la chorale voix ou de la chorale instrumentale, selon ce qui est confié
  const gerees = sectionsPartitions(user);
  const [chorale, setChorale] = useState(gerees[0] || 'Voix');
  const recueilsChorale = recueils.filter((r) => (r.chorale || 'Voix') === chorale);

  const charger = () => {
    chantService.classement({ chorale }).then(({ data }) => setDonnees(data)).catch(() => setDonnees({ partitions: [], sansPartition: [] }));
    recueilService.getAll().then(({ data }) => setRecueils(data)).catch(() => {});
  };
  useEffect(() => { setDonnees(null); charger(); }, [chorale]); // eslint-disable-line react-hooks/exhaustive-deps

  const correspond = (texte) => !q || texte.toLowerCase().includes(q.toLowerCase());

  const partitions = useMemo(() => (donnees?.partitions || []).filter((p) =>
    (onglet === 'Tous' || (p.format || LIBRE) === onglet)
    && correspond(`${p.chant.numero || ''} ${p.chant.titre} ${p.titre || ''} ${p.recueil?.nom || ''} ${p.emplacement || ''} ${p.numero || ''}`)
  ), [donnees, onglet, q]); // eslint-disable-line react-hooks/exhaustive-deps

  // Regroupement par recueil (ou par emplacement pour les partitions libres)
  const groupes = useMemo(() => {
    const m = new Map();
    partitions.forEach((p) => {
      const cle = p.recueil?._id || `${p.format || LIBRE}::${p.emplacement || ''}`;
      if (!m.has(cle)) {
        m.set(cle, {
          cle,
          titre: p.recueil?.nom || (p.format === LIBRE || !p.format ? (p.emplacement || 'Emplacement non précisé') : `${p.format} · recueil non précisé`),
          format: p.format || LIBRE,
          lieu: p.recueil?.emplacement,
          items: []
        });
      }
      m.get(cle).items.push(p);
    });
    return [...m.values()]
      .map((g) => ({ ...g, items: g.items.sort((a, b) => compareNumero(a.numero, b.numero) || a.chant.titre.localeCompare(b.chant.titre)) }))
      .sort((a, b) => FORMATS.indexOf(a.format) - FORMATS.indexOf(b.format) || a.titre.localeCompare(b.titre));
  }, [partitions]);

  const sansPartition = (donnees?.sansPartition || []).filter((c) => correspond(`${c.numero || ''} ${c.titre}`));
  const nb = (fmt) => (donnees?.partitions || []).filter((p) => (p.format || LIBRE) === fmt).length;

  const supprimer = async (p) => {
    if (!confirm(`Retirer la partition « ${p.titre || p.chant.titre} » du classement ?`)) return;
    try { await chantService.supprimerPartition(p.chant._id, p._id); toast.success('Partition retirée'); charger(); }
    catch (err) { toast.error(err.response?.data?.message || 'Suppression impossible'); }
  };

  if (!donnees) return <Loader />;

  const onglets = ['Tous', ...FORMATS, SANS];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Musique"
        title="Classement des partitions"
        subtitle="Où trouver chaque partition : recueils Hymne, recueils agrafés, fardes étuis et partitions libres."
      >
        <button onClick={() => setChoixChant(true)} className="btn-primary"><Plus size={16} /> Classer une partition</button>
      </PageHeader>

      {gerees.length > 1 && (
        <div className="segmented">
          {gerees.map((c) => (
            <button key={c} onClick={() => setChorale(c)} className={`segment ${chorale === c ? 'segment-active' : ''}`}>{LIBELLE_CHORALE[c]}</button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px rounded-xl overflow-hidden border border-navy-700/60 bg-navy-700/60">
        {[...FORMATS.map((f) => [f, nb(f)]), [SANS, donnees.sansPartition.length]].map(([l, n]) => (
          <button key={l} onClick={() => setOnglet(l)} className={`text-left px-4 py-4 transition-colors ${onglet === l ? 'bg-navy-800' : 'bg-navy-850 hover:bg-navy-800'}`}>
            <p className={`font-display text-2xl font-semibold tabular-nums ${l === SANS && n ? 'text-gold-300' : 'text-cream-50'}`}>{n}</p>
            <p className="text-xs text-cream-400 mt-0.5">{l}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6 items-start">
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
              <input className="input pl-10" placeholder="Cantique, numéro, recueil, classeur…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <select className="input md:w-56" value={onglet} onChange={(e) => setOnglet(e.target.value)} aria-label="Format">
              {onglets.map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>

          {onglet === SANS ? (
            sansPartition.length === 0 ? (
              <EmptyState icon={Library} title="Tous les cantiques ont une partition classée" text="Bravo, le classement est complet." />
            ) : (
              <div className="card">
                <div className="flex items-center gap-2 mb-4">
                  <AlertCircle size={16} className="text-gold-300" />
                  <h2 className="section-title">Cantiques sans partition classée</h2>
                </div>
                <ul className="divide-y divide-navy-700/50">
                  {sansPartition.map((c) => (
                    <li key={c._id} className="flex items-center gap-3 py-2.5">
                      <Link to={`/chants/${c._id}`} className="flex-1 min-w-0 text-sm text-cream-100 hover:text-coral-300 truncate">
                        {c.numero && <span className="text-cream-400">n° {c.numero} · </span>}{c.titre}
                      </Link>
                      <button onClick={() => setForm({ chantId: c._id, chantTitre: c.titre })} className="btn-secondary btn-sm"><Upload size={14} /> Classer</button>
                    </li>
                  ))}
                </ul>
              </div>
            )
          ) : groupes.length === 0 ? (
            <EmptyState icon={Library} title="Aucune partition dans ce classement"
              text={onglet === 'Tous' ? 'Commencez par créer vos recueils, puis classez les partitions de chaque cantique.' : `Aucune partition au format « ${onglet} » pour le moment.`}>
              <button onClick={() => setChoixChant(true)} className="btn-primary"><Plus size={16} /> Classer une partition</button>
            </EmptyState>
          ) : (
            groupes.map((g) => (
              <section key={g.cle} className="card">
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  {g.format === LIBRE ? <MapPin size={16} className="text-coral-400" /> : <BookOpen size={16} className="text-coral-400" />}
                  <h2 className="section-title">{g.titre}</h2>
                  <span className={formatTag[g.format]}>{g.format}</span>
                  <span className="text-sm text-cream-400 ml-auto">{g.items.length} partition{g.items.length > 1 ? 's' : ''}{g.lieu ? ` · ${g.lieu}` : ''}</span>
                </div>
                <div className="space-y-3">
                  {g.items.map((p) => (
                    <div key={p._id}>
                      <Link to={`/chants/${p.chant._id}`} className="text-xs text-cream-400 hover:text-coral-300 ml-1">
                        {p.numero ? <strong className="text-cream-200">N° {p.numero}</strong> : 'Sans numéro'} · {p.chant.titre}
                      </Link>
                      <ul className="mt-1">
                        <PartitionLigne p={p} gestion
                          onModifier={(x) => setForm({ chantId: p.chant._id, chantTitre: p.chant.titre, partition: x })}
                          onSupprimer={supprimer} />
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Recueils */}
        <div className="space-y-6">
          <div className="card">
            <div className="flex items-center justify-between mb-1">
              <h2 className="section-title">Recueils et classeurs</h2>
              {gestionRecueils && <button onClick={() => setRecueilEdite({ nom: '', format: 'Recueil Hymne', description: '', emplacement: '', chorale })} className="icon-btn" title="Nouveau recueil"><Plus size={18} /></button>}
            </div>
            <p className="text-xs text-cream-400 mb-4">Recueils Hymne, recueils agrafés et fardes étuis</p>
            {recueilsChorale.length === 0 ? (
              <p className="text-sm text-cream-400">Aucun recueil enregistré.{gestionRecueils && ' Ajoutez-les pour y ranger les partitions.'}</p>
            ) : (
              <div className="space-y-4">
                {FORMATS.filter((f) => f !== LIBRE).map((fmt) => {
                  const liste = recueilsChorale.filter((r) => r.format === fmt);
                  if (!liste.length) return null;
                  return (
                    <div key={fmt}>
                      <p className="eyebrow mb-2">{fmt}</p>
                      <ul className="space-y-1">
                        {liste.map((r) => (
                          <li key={r._id} className={`flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-navy-800 ${r.actif === false ? 'opacity-50' : ''}`}>
                            <BookOpen size={14} className="text-cream-400 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-cream-100 truncate">{r.nom}{r.actif === false && <span className="text-cream-400"> (archivé)</span>}</p>
                              {r.emplacement && <p className="text-[11px] text-cream-400 truncate">{r.emplacement}</p>}
                            </div>
                            <span className="text-xs text-cream-400 tabular-nums">{r.partitions}</span>
                            {gestionRecueils && <button onClick={() => setRecueilEdite(r)} className="icon-btn p-1" title="Modifier"><Pencil size={14} /></button>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div className="card">
            <h2 className="section-title mb-3">Formats</h2>
            <dl className="space-y-2.5 text-sm">
              {FORMATS.map((f) => (
                <div key={f} className="flex gap-2 items-start">
                  <dt><span className={formatTag[f]}>{f}</span></dt>
                  <dd className="text-cream-400 text-xs pt-0.5">{FORMATS_DETAIL[f]}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {choixChant && (
        <ChoixChant onClose={() => setChoixChant(false)} onChoix={(c) => { setChoixChant(false); setForm({ chantId: c._id, chantTitre: c.titre }); }} />
      )}
      {form && (
        <PartitionForm chantId={form.chantId} chantTitre={form.chantTitre} partition={form.partition} recueils={recueils} chorale={chorale}
          onClose={() => setForm(null)} onFait={() => { setForm(null); charger(); }} />
      )}
      {recueilEdite && <RecueilForm initial={recueilEdite} onClose={() => setRecueilEdite(null)} onFait={() => { setRecueilEdite(null); charger(); }} />}
    </div>
  );
}

function ChoixChant({ onClose, onChoix }) {
  const [chants, setChants] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => { chantService.getAll().then(({ data }) => setChants(data)); }, []);
  const visibles = (chants || []).filter((c) => `${c.numero || ''} ${c.titre}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Modal title="Quel cantique ?" onClose={onClose}>
      <div className="p-6 space-y-4">
        <div className="relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
          <input autoFocus className="input pl-10" placeholder="Titre ou numéro…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="max-h-80 overflow-y-auto surface p-1.5 space-y-0.5">
          {chants === null ? <Loader /> : visibles.length === 0 ? (
            <p className="text-sm text-cream-400 p-3">Aucun cantique trouvé. Le cantique doit d'abord être ajouté au répertoire par un dirigeant.</p>
          ) : visibles.map((c) => (
            <button key={c._id} onClick={() => onChoix(c)} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left hover:bg-navy-750">
              <span className="flex-1 text-sm text-cream-100 truncate">{c.numero && <span className="text-cream-400">n° {c.numero} · </span>}{c.titre}</span>
              <span className="text-xs text-cream-400">{c.partitions?.length || 0} classée{(c.partitions?.length || 0) > 1 ? 's' : ''}</span>
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}

function RecueilForm({ initial, onClose, onFait }) {
  const [f, setF] = useState({ ...initial, actif: initial.actif !== false });
  const enregistrer = async (e) => {
    e.preventDefault();
    try {
      if (f._id) await recueilService.update(f._id, f); else await recueilService.create(f);
      toast.success(f._id ? 'Recueil mis à jour' : 'Recueil ajouté');
      onFait();
    } catch (err) { toast.error(err.response?.data?.message || 'Enregistrement impossible'); }
  };
  const supprimer = async () => {
    if (!confirm(`Supprimer le recueil « ${f.nom} » ?`)) return;
    try { await recueilService.remove(f._id); toast.success('Recueil supprimé'); onFait(); }
    catch (err) { toast.error(err.response?.data?.message || 'Suppression impossible'); }
  };
  return (
    <Modal title={f._id ? 'Modifier le recueil' : 'Nouveau recueil'} onClose={onClose}>
      <form onSubmit={enregistrer} className="p-6 space-y-5">
        <div>
          <label className="label">Nom *</label>
          <input className="input" required value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} placeholder="Ex. Recueil agrafé n° 2" />
        </div>
        <div>
          <label className="label">Chorale</label>
          <select className="input" value={f.chorale || 'Voix'} onChange={(e) => setF({ ...f, chorale: e.target.value })}>
            <option value="Voix">Chorale voix</option>
            <option value="Instrumentale">Chorale instrumentale</option>
          </select>
        </div>
        <div>
          <label className="label">Format *</label>
          <select className="input" value={f.format} onChange={(e) => setF({ ...f, format: e.target.value })}>
            {FORMATS.filter((x) => x !== LIBRE).map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Rangé où ?</label>
          <input className="input" value={f.emplacement || ''} onChange={(e) => setF({ ...f, emplacement: e.target.value })} placeholder="Ex. Armoire de la salle de répétition" />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea className="input" rows="2" value={f.description || ''} onChange={(e) => setF({ ...f, description: e.target.value })} />
        </div>
        {f._id && (
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={!f.actif} onChange={(e) => setF({ ...f, actif: !e.target.checked })} />
            <span className="text-sm text-cream-200 flex items-center gap-1.5"><Archive size={14} /> Archivé (n'est plus proposé au classement)</span>
          </label>
        )}
        <div className="flex gap-3">
          {f._id && <button type="button" onClick={supprimer} className="btn-danger" aria-label="Supprimer"><Trash2 size={16} /></button>}
          <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Annuler</button>
          <button type="submit" className="btn-primary flex-1 justify-center">Enregistrer</button>
        </div>
      </form>
    </Modal>
  );
}
