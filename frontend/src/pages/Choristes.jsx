import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Users, Phone, Pencil, Trash2, Guitar, LayoutGrid, List, SlidersHorizontal, Printer, GraduationCap } from 'lucide-react';
import ExportListe from '../components/ExportListe';
import { CHAMPS_CHORISTES, GROUPES_CHORISTES, triChoriste } from '../utils/impression';
import { choristeService } from '../services/choristeService';
import ChoristeForm from '../components/ChoristeForm';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { peut } from '../utils/roles';
import { PageHeader, EmptyState } from '../components/ui';
import Loader from '../components/Loader';
import { PUPITRES, ETATS_CIVILS, TRANCHES_AGE, TRANCHES_DETAIL, FONCTIONS_DIRIGEANTS, pupitreTag, initiale, trancheAge, nomComplet, sectionsDe, estApprenant, estMembre, apprentissageDe, libelleSections, libelleApprenant } from '../theme';

export default function Choristes() {
  const { user } = useAuth();
  const direction = peut(user, 'choristes.gerer');
  const suppression = peut(user, 'choristes.supprimer');
  const [choristes, setChoristes] = useState(null);
  const [search, setSearch] = useState('');
  const [f, setF] = useState({ section: '', pupitre: '', genre: '', etatCivil: '', tranche: '', categorie: '', actif: 'true' });
  const [vue, setVue] = useState('grille');
  const [filtresOuverts, setFiltresOuverts] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [exporter, setExporter] = useState(false);

  const load = () => choristeService.getAll().then(({ data }) => setChoristes(data));
  useEffect(() => { load(); }, []);

  const handleDelete = async (c) => {
    if (!confirm(`Supprimer définitivement la fiche de ${nomComplet(c)} ?`)) return;
    try { await choristeService.remove(c._id); toast.success('Fiche supprimée'); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Suppression réservée à l\'administrateur'); }
  };

  const filtered = useMemo(() => (choristes || []).filter((c) => {
    if (search && !`${c.nom} ${c.prenom || ''} ${c.instrument || ''}`.toLowerCase().includes(search.toLowerCase())) return false;
    if (f.section && !sectionsDe(c).includes(f.section)) return false;
    if (f.categorie === 'apprenant' && !estApprenant(c, f.section || undefined)) return false;
    if (f.categorie === 'membre' && !(f.section ? estMembre(c, f.section) : sectionsDe(c).some((s) => estMembre(c, s)))) return false;
    if (f.pupitre && c.pupitre !== f.pupitre) return false;
    if (f.genre && c.genre !== f.genre) return false;
    if (f.etatCivil && (c.etatCivil || 'Célibataire') !== f.etatCivil) return false;
    if (f.tranche && trancheAge(c.dateNaissance) !== f.tranche) return false;
    if (f.actif && String(c.actif) !== f.actif) return false;
    return true;
  }), [choristes, search, f]);

  const actifs = (choristes || []).filter((c) => c.actif);
  const stats = [
    ['Chorale voix', actifs.filter((c) => sectionsDe(c).includes('Voix')).length],
    ['Instrumentale', actifs.filter((c) => sectionsDe(c).includes('Instrumentale')).length],
    ['Les deux', actifs.filter((c) => sectionsDe(c).length === 2).length],
    ['Apprenants', actifs.filter((c) => estApprenant(c)).length],
    ['Frères', actifs.filter((c) => c.genre === 'Frère').length],
    ['Sœurs', actifs.filter((c) => c.genre === 'Sœur').length],
    ['Marié(e)s', actifs.filter((c) => c.etatCivil === 'Marié(e)').length],
    ['Célibataires', actifs.filter((c) => (c.etatCivil || 'Célibataire') === 'Célibataire').length]
  ];
  const nbFiltres = Object.entries(f).filter(([k, v]) => v && !(k === 'actif' && v === 'true')).length;

  const openNew = () => { setEditing(null); setShowForm(true); };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (choristes === null) return <Loader />;

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Vie de la chorale" title="Choristes" subtitle="Les membres de la chorale voix et de la chorale instrumentale.">
        <button onClick={() => setExporter(true)} className="btn-secondary"><Printer size={16} /> Imprimer / exporter</button>
        {direction && <button onClick={openNew} className="btn-primary"><Plus size={16} /> Nouveau choriste</button>}
      </PageHeader>

      {/* Composition */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-px rounded-xl overflow-hidden border border-navy-700/60 bg-navy-700/60">
        {stats.map(([l, n]) => (
          <div key={l} className="bg-navy-850 px-4 py-4">
            <p className="font-display text-2xl font-semibold text-cream-50 tabular-nums">{n}</p>
            <p className="text-xs text-cream-400 mt-0.5">{l}</p>
          </div>
        ))}
      </div>

      {/* Recherche et filtres */}
      <div className="card space-y-4">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-navy-400" size={18} />
            <input className="input pl-11" placeholder="Rechercher par nom ou instrument…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="segmented">
            {[['', 'Tous'], ['Voix', 'Voix'], ['Instrumentale', 'Instrumentale']].map(([v, l]) => (
              <button key={l} onClick={() => setF({ ...f, section: v, pupitre: v === 'Instrumentale' ? '' : f.pupitre })} className={`segment ${f.section === v ? 'segment-active' : ''}`}>{l}</button>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={() => setFiltresOuverts((o) => !o)} className={`btn-secondary ${filtresOuverts ? 'border-coral-500/50' : ''}`}>
              <SlidersHorizontal size={16} /> Filtres{nbFiltres > 0 && <span className="tag-coral ml-1">{nbFiltres}</span>}
            </button>
            <div className="segmented">
              <button onClick={() => setVue('grille')} className={`segment ${vue === 'grille' ? 'segment-active' : ''}`} aria-label="Vue en grille"><LayoutGrid size={16} /></button>
              <button onClick={() => setVue('liste')} className={`segment ${vue === 'liste' ? 'segment-active' : ''}`} aria-label="Vue en liste"><List size={16} /></button>
            </div>
          </div>
        </div>
        {filtresOuverts && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 pt-4 divider animate-fade">
            <div>
              <label className="label">Catégorie</label>
              <select className="input py-2" value={f.categorie} onChange={set('categorie')}>
                <option value="">Tous</option><option value="membre">Membres</option><option value="apprenant">Apprenants</option>
              </select>
            </div>
            <div>
              <label className="label">Pupitre</label>
              <select className="input py-2" value={f.pupitre} onChange={set('pupitre')}>
                <option value="">Tous</option>
                {PUPITRES.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Genre</label>
              <select className="input py-2" value={f.genre} onChange={set('genre')}>
                <option value="">Tous</option><option>Frère</option><option>Sœur</option>
              </select>
            </div>
            <div>
              <label className="label">État civil</label>
              <select className="input py-2" value={f.etatCivil} onChange={set('etatCivil')}>
                <option value="">Tous</option>
                {ETATS_CIVILS.map((e) => <option key={e}>{e}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Tranche d'âge</label>
              <select className="input py-2" value={f.tranche} onChange={set('tranche')}>
                <option value="">Toutes</option>
                {TRANCHES_AGE.map((t) => <option key={t} value={t}>{t} ({TRANCHES_DETAIL[t]})</option>)}
              </select>
            </div>
            <div>
              <label className="label">Statut</label>
              <select className="input py-2" value={f.actif} onChange={set('actif')}>
                <option value="true">Actifs</option><option value="false">Inactifs</option><option value="">Tous</option>
              </select>
            </div>
          </div>
        )}
      </div>

      <p className="text-sm text-cream-400 -mt-4">{filtered.length} choriste{filtered.length > 1 ? 's' : ''} affiché{filtered.length > 1 ? 's' : ''}</p>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="Aucun choriste ne correspond" text={choristes.length ? 'Modifiez la recherche ou les filtres.' : 'Ajoutez les membres de votre chorale.'}>
          {direction && !choristes.length && <button onClick={openNew} className="btn-primary"><Plus size={16} /> Ajouter un choriste</button>}
        </EmptyState>
      ) : vue === 'liste' ? (
        <div className="card p-0 overflow-x-auto">
          <table className="table">
            <thead><tr><th>Nom</th><th>Chorale</th><th>Pupitre / instrument</th><th>Âge</th><th>État civil</th><th>Téléphone</th>{direction && <th />}</tr></thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c._id} className={!c.actif ? 'opacity-60' : ''}>
                  <td><Link to={`/choristes/${c._id}`} className="flex items-center gap-3 font-semibold text-cream-50 hover:text-coral-300"><div className="avatar w-8 h-8 text-xs">{initiale(c.nom)}</div>{nomComplet(c)}</Link></td>
                  <td>{libelleSections(c)}</td>
                  <td>{c.pupitre && <span className={pupitreTag[c.pupitre]}>{c.pupitre}</span>} {c.instrument && <span className="text-cream-300 text-xs">{c.instrument}</span>}</td>
                  <td className="text-cream-300">{trancheAge(c.dateNaissance) || '—'}</td>
                  <td className="text-cream-300">{c.etatCivil || '—'}</td>
                  <td>{c.telephone ? <a href={`tel:${c.telephone}`} className="hover:text-coral-300">{c.telephone}</a> : '—'}</td>
                  {direction && <td className="text-right whitespace-nowrap">
                    <button onClick={() => { setEditing(c); setShowForm(true); }} className="icon-btn" title="Modifier"><Pencil size={15} /></button>
                    {suppression && <button onClick={() => handleDelete(c)} className="icon-btn-danger" title="Supprimer"><Trash2 size={15} /></button>}
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <div key={c._id} className={`card card-hover flex flex-col ${!c.actif ? 'opacity-60' : ''}`}>
              <Link to={`/choristes/${c._id}`} className="flex items-center gap-3 min-w-0">
                <div className="avatar w-12 h-12 text-lg">{initiale(c.nom)}</div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-cream-50 truncate">{nomComplet(c)}</h3>
                  <p className="text-xs text-cream-400">{c.fonction && c.fonction !== 'Choriste' ? c.fonction : 'Choriste'}{trancheAge(c.dateNaissance) && ` · ${trancheAge(c.dateNaissance)}`}</p>
                </div>
              </Link>
              <div className="flex flex-wrap gap-1.5 mt-4">
                {apprentissageDe(c).map((s) => <span key={s} className="tag-gold"><GraduationCap size={11} /> {libelleApprenant(s)}</span>)}
                {estMembre(c, 'Instrumentale') && <span className="tag-sky"><Guitar size={11} /> Instrumentale</span>}
                {c.pupitre && <span className={pupitreTag[c.pupitre]}>{c.pupitre}</span>}
                {c.instrument && <span className="tag-muted">{c.instrument}</span>}
                {c.etatCivil && <span className="tag-muted">{c.etatCivil}</span>}
                {!c.actif && <span className="tag-muted">Inactif</span>}
              </div>
              <div className="flex-1" />
              <div className="flex items-center gap-2 mt-5 pt-4 divider">
                {c.telephone ? <a href={`tel:${c.telephone}`} className="text-sm text-cream-300 hover:text-coral-300 flex items-center gap-2 flex-1 truncate"><Phone size={14} className="text-navy-400" /> {c.telephone}</a> : <span className="flex-1" />}
                {direction && (
                  <>
                    <button onClick={() => { setEditing(c); setShowForm(true); }} className="icon-btn" title="Modifier"><Pencil size={16} /></button>
                    {suppression && <button onClick={() => handleDelete(c)} className="icon-btn-danger" title="Supprimer"><Trash2 size={16} /></button>}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <ChoristeForm choriste={editing} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />
      )}

      {exporter && (
        <ExportListe
          titre="Liste des choristes"
          elements={choristes}
          nom={nomComplet}
          tri={triChoriste}
          champs={CHAMPS_CHORISTES}
          groupements={GROUPES_CHORISTES}
          filtres={[
            { cle: 'actifs', label: 'Tous les membres actifs', appliquer: (l) => l.filter((c) => c.actif) },
            { cle: 'voix', label: 'Chorale voix', appliquer: (l) => l.filter((c) => c.actif && sectionsDe(c).includes('Voix')) },
            { cle: 'instru', label: 'Chorale instrumentale', appliquer: (l) => l.filter((c) => c.actif && sectionsDe(c).includes('Instrumentale')) },
            { cle: 'apprenants', label: 'Apprenants', appliquer: (l) => l.filter((c) => c.actif && estApprenant(c)) },
            { cle: 'dirigeants', label: 'Dirigeants', appliquer: (l) => l.filter((c) => c.actif && FONCTIONS_DIRIGEANTS.includes(c.fonction)) },
            { cle: 'affiches', label: `Sélection à l'écran (${filtered.length})`, appliquer: () => filtered },
            { cle: 'inactifs', label: 'Membres inactifs', appliquer: (l) => l.filter((c) => !c.actif) }
          ]}
          onClose={() => setExporter(false)}
        />
      )}
    </div>
  );
}
