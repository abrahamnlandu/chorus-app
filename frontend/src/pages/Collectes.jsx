import { useEffect, useMemo, useState } from 'react';
import { HeartHandshake, Plus, Trash2, Edit, EyeOff, CheckCircle2, Lock, Unlock } from 'lucide-react';
import toast from 'react-hot-toast';
import { collecteService } from '../services/collecteService';
import { choristeService } from '../services/choristeService';
import { useAuth } from '../context/AuthContext';
import { peut } from '../utils/roles';
import { nomComplet, statutTag, formatDate } from '../theme';
import { formatMontant } from '../utils/currency';
import { EmptyState } from '../components/ui';
import Modal from '../components/Modal';

const MODES = ['Espèces', 'M-Pesa', 'Airtel Money', 'Orange Money', 'Virement', 'Autre'];
const vide = { titre: '', motif: '', qui: 'membre', beneficiaire: '', beneficiaireLibre: '', beneficiaireMasque: false, montant: '', devise: 'CDF', dateLimite: '' };

const erreur = (err) => toast.error(err.response?.data?.message || 'Opération impossible');
const totalTexte = (t) => ['CDF', 'USD'].filter((d) => t?.[d]).map((d) => formatMontant(t[d], d)).join(' + ') || formatMontant(0, 'CDF');

function beneficiaireDe(c) {
  if (c.beneficiaire) return nomComplet(c.beneficiaire);
  if (c.beneficiaireLibre) return c.beneficiaireLibre;
  if (c.beneficiaireMasque) return 'Bénéficiaire connu des dirigeants';
  return 'Bénéficiaire non précisé';
}

/**
 * Collectes d'entraide.
 * Pas de cotisation mensuelle : un dirigeant ouvre une collecte quand un membre (ou une personne) est dans le besoin.
 * Les membres voient les collectes ouvertes, les totaux et leurs propres dons ; les dirigeants enregistrent les dons.
 */
export default function Collectes() {
  const { user } = useAuth();
  const ouvrir = peut(user, 'collectes.ouvrir');
  const [collectes, setCollectes] = useState(null);
  const [membres, setMembres] = useState([]);
  const [edition, setEdition] = useState(null);   // collecte en cours d'édition (ou vide pour une nouvelle)
  const [don, setDon] = useState(null);           // collecte qui reçoit un don

  const charger = () => collecteService.getAll().then(({ data }) => setCollectes(data)).catch(() => setCollectes([]));
  useEffect(() => { charger(); }, []);
  useEffect(() => { if (ouvrir) choristeService.getAll({ actif: true }).then(({ data }) => setMembres(data)).catch(() => {}); }, [ouvrir]);

  const remplacer = (c) => setCollectes((l) => l.map((x) => (x._id === c._id ? c : x)));
  const ouvertes = useMemo(() => (collectes || []).filter((c) => c.statut === 'Ouverte'), [collectes]);
  const fermees = useMemo(() => (collectes || []).filter((c) => c.statut !== 'Ouverte'), [collectes]);

  const statut = async (c, s) => {
    if (s === 'Remise' && !confirm('Confirmer que la somme a été remise au bénéficiaire ?')) return;
    try { remplacer((await collecteService.update(c._id, { statut: s })).data); toast.success(s === 'Ouverte' ? 'Collecte rouverte' : s === 'Remise' ? 'Remise enregistrée' : 'Collecte clôturée'); } catch (err) { erreur(err); }
  };
  const supprimer = async (c) => {
    if (!confirm(`Supprimer la collecte « ${c.titre} » et tous ses dons ?`)) return;
    try { await collecteService.remove(c._id); setCollectes((l) => l.filter((x) => x._id !== c._id)); toast.success('Collecte supprimée'); } catch (err) { erreur(err); }
  };
  const retirerDon = async (c, d) => {
    if (!confirm('Retirer ce don ?')) return;
    try { remplacer((await collecteService.retirerDon(c._id, d._id)).data); } catch (err) { erreur(err); }
  };

  const Carte = ({ c }) => {
    const pct = c.objectif?.montant ? Math.min(100, Math.round(((c.totaux?.[c.objectif.devise] || 0) / c.objectif.montant) * 100)) : null;
    return (
      <div className="card space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-semibold text-cream-50">{c.titre}</h3>
            <p className="text-sm text-cream-300 flex items-center gap-1.5">
              {c.beneficiaireMasque && <EyeOff size={13} className="text-cream-400" />} Pour : {beneficiaireDe(c)}
            </p>
          </div>
          <span className={statutTag[c.statut] || 'tag-muted'}>{c.statut}</span>
        </div>
        {c.motif && <p className="text-sm text-cream-300 whitespace-pre-line">{c.motif}</p>}

        <div className="surface p-4">
          <p className="text-xs text-cream-400 mb-1">Collecté · {c.nombreDons || 0} don{c.nombreDons > 1 ? 's' : ''}</p>
          <p className="font-display text-2xl font-semibold text-cream-50 tabular-nums">{totalTexte(c.totaux)}</p>
          {pct !== null && (<>
            <p className="text-xs text-cream-400 mt-1">Objectif : {formatMontant(c.objectif.montant, c.objectif.devise)} ({pct} %)</p>
            <div className="progress h-1.5 mt-2"><div className="progress-bar" style={{ width: `${pct}%` }} /></div>
          </>)}
        </div>

        <p className="text-xs text-cream-400">
          Demandée par {c.demandeePar?.nom || 'un dirigeant'}{c.dateLimite && ` · jusqu'au ${formatDate(c.dateLimite)}`}
          {c.statut === 'Remise' && c.remise?.date && ` · remise le ${formatDate(c.remise.date)}`}
        </p>

        {c.contributions?.length > 0 && (
          <div>
            <p className="label">{ouvrir ? 'Dons enregistrés' : 'Vos dons'}</p>
            <ul className="divide-y divide-navy-700/60 text-sm">
              {c.contributions.map((d) => (
                <li key={d._id} className="flex items-center justify-between gap-3 py-2">
                  <span className="text-cream-200 truncate">
                    {d.anonyme ? 'Anonyme' : d.choriste ? nomComplet(d.choriste) : d.nomLibre}
                    <span className="text-cream-400"> · {d.mode} · {formatDate(d.date, { day: 'numeric', month: 'short' })}</span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    <strong className="text-cream-50 tabular-nums">{formatMontant(d.montant, d.devise)}</strong>
                    {c.gerable && <button onClick={() => retirerDon(c, d)} className="btn-ghost btn-sm" title="Retirer ce don"><Trash2 size={13} /></button>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {c.gerable && (
          <div className="flex flex-wrap gap-2">
            {c.statut === 'Ouverte' && <button onClick={() => setDon(c)} className="btn-primary btn-sm"><Plus size={14} /> Enregistrer un don</button>}
            <button onClick={() => setEdition(c)} className="btn-secondary btn-sm"><Edit size={14} /> Modifier</button>
            {c.statut === 'Ouverte' && <button onClick={() => statut(c, 'Clôturée')} className="btn-secondary btn-sm"><Lock size={14} /> Clôturer</button>}
            {c.statut === 'Clôturée' && <button onClick={() => statut(c, 'Ouverte')} className="btn-secondary btn-sm"><Unlock size={14} /> Rouvrir</button>}
            {c.statut !== 'Remise' && <button onClick={() => statut(c, 'Remise')} className="btn-secondary btn-sm"><CheckCircle2 size={14} /> Somme remise</button>}
            <button onClick={() => supprimer(c)} className="btn-danger btn-sm ml-auto"><Trash2 size={14} /></button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <div className="page-header">
        <div>
          <p className="eyebrow mb-2">Entraide</p>
          <h1 className="page-title">Collectes d'entraide</h1>
          <p className="page-subtitle">Il n'y a pas de cotisation régulière : une collecte est ouverte à la demande des dirigeants pour soutenir un membre dans le besoin.</p>
        </div>
        {ouvrir && <button onClick={() => setEdition(vide)} className="btn-primary"><Plus size={16} /> Ouvrir une collecte</button>}
      </div>

      {collectes === null ? <p className="text-cream-400">Chargement…</p>
        : collectes.length === 0 ? (
          <EmptyState icon={HeartHandshake} title="Aucune collecte" text={ouvrir ? 'Ouvrez une collecte quand un membre a besoin d\'aide.' : 'Les collectes ouvertes par les dirigeants apparaîtront ici.'} />
        ) : (<>
          {ouvertes.length > 0 && (
            <section className="space-y-4">
              <h2 className="section-title">En cours</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">{ouvertes.map((c) => <Carte key={c._id} c={c} />)}</div>
            </section>
          )}
          {fermees.length > 0 && (
            <section className="space-y-4">
              <h2 className="section-title">Terminées</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">{fermees.map((c) => <Carte key={c._id} c={c} />)}</div>
            </section>
          )}
        </>)}

      {edition && <FormCollecte collecte={edition} membres={membres} onClose={() => setEdition(null)}
        onSaved={(c, nouvelle) => { setEdition(null); nouvelle ? setCollectes((l) => [c, ...l]) : remplacer(c); }} />}
      {don && <FormDon collecte={don} membres={membres} onClose={() => setDon(null)} onSaved={(c) => { setDon(null); remplacer(c); }} />}
    </div>
  );
}

function FormCollecte({ collecte, membres, onClose, onSaved }) {
  const nouvelle = !collecte._id;
  const [f, setF] = useState(() => nouvelle ? vide : {
    titre: collecte.titre, motif: collecte.motif || '',
    qui: collecte.beneficiaire ? 'membre' : collecte.beneficiaireLibre ? 'autre' : 'inconnu',
    beneficiaire: collecte.beneficiaire?._id || '', beneficiaireLibre: collecte.beneficiaireLibre || '',
    beneficiaireMasque: !!collecte.beneficiaireMasque,
    montant: collecte.objectif?.montant || '', devise: collecte.objectif?.devise || 'CDF',
    dateLimite: collecte.dateLimite ? collecte.dateLimite.slice(0, 10) : ''
  });
  const [envoi, setEnvoi] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const envoyer = async (e) => {
    e.preventDefault();
    const corps = {
      titre: f.titre, motif: f.motif,
      beneficiaire: f.qui === 'membre' ? f.beneficiaire || null : null,
      beneficiaireLibre: f.qui === 'autre' ? f.beneficiaireLibre : '',
      beneficiaireMasque: f.qui !== 'inconnu' && f.beneficiaireMasque,
      objectif: f.montant ? { montant: Number(f.montant), devise: f.devise } : null,
      dateLimite: f.dateLimite || null
    };
    setEnvoi(true);
    try {
      const { data } = nouvelle ? await collecteService.create(corps) : await collecteService.update(collecte._id, corps);
      toast.success(nouvelle ? 'Collecte ouverte' : 'Collecte mise à jour');
      onSaved(data, nouvelle);
    } catch (err) { erreur(err); } finally { setEnvoi(false); }
  };

  return (
    <Modal title={nouvelle ? 'Ouvrir une collecte' : 'Modifier la collecte'} onClose={onClose} size="max-w-lg">
      <form onSubmit={envoyer} className="space-y-4">
        <div>
          <label className="label">Titre *</label>
          <input className="input" required value={f.titre} onChange={set('titre')} placeholder="Ex. Soutien suite à une hospitalisation" />
        </div>
        <div>
          <label className="label">Motif</label>
          <textarea className="input" rows={3} value={f.motif} onChange={set('motif')} placeholder="Ce que les membres doivent savoir" />
        </div>
        <div>
          <label className="label">Bénéficiaire</label>
          <div className="flex flex-wrap gap-2 mb-2">
            {[['membre', 'Un membre'], ['autre', 'Une autre personne'], ['inconnu', 'Non précisé']].map(([v, l]) => (
              <button type="button" key={v} onClick={() => setF({ ...f, qui: v })} className={f.qui === v ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}>{l}</button>
            ))}
          </div>
          {f.qui === 'membre' && (
            <select className="input" value={f.beneficiaire} onChange={set('beneficiaire')} required>
              <option value="">Choisir le membre…</option>
              {membres.map((m) => <option key={m._id} value={m._id}>{nomComplet(m)}</option>)}
            </select>
          )}
          {f.qui === 'autre' && <input className="input" value={f.beneficiaireLibre} onChange={set('beneficiaireLibre')} placeholder="Nom de la personne" required />}
          {f.qui !== 'inconnu' && (
            <label className="flex items-center gap-2 text-sm text-cream-300 mt-2">
              <input type="checkbox" checked={f.beneficiaireMasque} onChange={set('beneficiaireMasque')} />
              Discrétion : le nom n'est visible que des dirigeants
            </label>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Objectif (facultatif)</label>
            <input type="number" min="0" className="input" value={f.montant} onChange={set('montant')} />
          </div>
          <div>
            <label className="label">Devise</label>
            <select className="input" value={f.devise} onChange={set('devise')}><option value="CDF">Franc congolais</option><option value="USD">Dollar US</option></select>
          </div>
        </div>
        <div>
          <label className="label">Date limite (facultatif)</label>
          <input type="date" className="input" value={f.dateLimite} onChange={set('dateLimite')} />
        </div>
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
          <button disabled={envoi} className="btn-primary">{nouvelle ? 'Ouvrir la collecte' : 'Enregistrer'}</button>
        </div>
      </form>
    </Modal>
  );
}

function FormDon({ collecte, membres, onClose, onSaved }) {
  const [f, setF] = useState({ choriste: '', nomLibre: '', anonyme: false, montant: '', devise: collecte.objectif?.devise || 'CDF', mode: 'Espèces', date: new Date().toISOString().slice(0, 10) });
  const [envoi, setEnvoi] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const envoyer = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    try {
      const { data } = await collecteService.ajouterDon(collecte._id, { ...f, choriste: f.choriste || undefined, montant: Number(f.montant) });
      toast.success('Don enregistré');
      onSaved(data);
    } catch (err) { erreur(err); } finally { setEnvoi(false); }
  };

  return (
    <Modal title={`Don pour « ${collecte.titre} »`} onClose={onClose}>
      <form onSubmit={envoyer} className="space-y-4">
        <div>
          <label className="label">Donateur</label>
          <select className="input" value={f.choriste} onChange={set('choriste')}>
            <option value="">Personne hors liste des membres</option>
            {membres.map((m) => <option key={m._id} value={m._id}>{nomComplet(m)}</option>)}
          </select>
          {!f.choriste && <input className="input mt-2" value={f.nomLibre} onChange={set('nomLibre')} placeholder="Nom (laisser vide si anonyme)" />}
          <label className="flex items-center gap-2 text-sm text-cream-300 mt-2">
            <input type="checkbox" checked={f.anonyme} onChange={set('anonyme')} /> Don anonyme (le nom n'apparaît pas)
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Montant *</label>
            <input type="number" min="0" step="any" className="input" required value={f.montant} onChange={set('montant')} />
          </div>
          <div>
            <label className="label">Devise</label>
            <select className="input" value={f.devise} onChange={set('devise')}><option value="CDF">Franc congolais</option><option value="USD">Dollar US</option></select>
          </div>
          <div>
            <label className="label">Mode</label>
            <select className="input" value={f.mode} onChange={set('mode')}>{MODES.map((m) => <option key={m}>{m}</option>)}</select>
          </div>
          <div>
            <label className="label">Date</label>
            <input type="date" className="input" value={f.date} onChange={set('date')} />
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
          <button disabled={envoi} className="btn-primary">Enregistrer le don</button>
        </div>
      </form>
    </Modal>
  );
}
