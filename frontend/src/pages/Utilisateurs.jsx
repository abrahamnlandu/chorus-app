import { useEffect, useState } from 'react';
import { Plus, ShieldCheck, Pencil, Trash2, Link2, KeyRound, ClipboardCheck, Check, Minus, ChevronDown, Mic2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { userService } from '../services/userService';
import { choristeService } from '../services/choristeService';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/ui';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import { initiale, nomComplet } from '../theme';
import { ROLE_LABELS, ROLES_ASSIGNABLES, ROLE_DESCRIPTIONS, roleTag, peut, DELEGATION_LABELS, DELEGATIONS_MEMBRE, DELEGATIONS_DIRIGEANT, LIBELLE_CHORALE } from '../utils/roles';

const PLURIELS = {
  admin: 'Administrateurs', responsable: 'Dirigeants responsables', dirigeant: 'Dirigeants',
  partitions: 'Gestionnaires des partitions', choriste: 'Choristes'
};

/** Principaux droits, affichés en clair pour l'administrateur */
const DROITS = [
  ['Gérer les comptes et les rôles', 'utilisateurs.gerer'],
  ['Organiser le planning et affecter les dirigeants', 'planning.organiser'],
  ['Publier les cantiques chantés ou joués', 'seances.publier'],
  ["Ouvrir une collecte d'entraide", 'collectes.ouvrir'],
  ['Confier la liste de présence', 'equipe.gerer'],
  ['Diriger, confirmer ou décliner une séance', 'planning.repondre'],
  ['Donner et corriger les devoirs', 'devoirs.donner'],
  ['Créer et modifier les cantiques', 'repertoire.gerer'],
  ['Demander des partitions', 'demandes.creer'],
  ['Préparer les partitions demandées', 'demandes.traiter'],
  ['Classer les partitions (PDF, recueils)', 'partitions.gerer'],
  ['Faire la liste de présence', 'presences.pointer'],
  ['Voir les fiches des choristes', 'choristes.voir'],
  ['Rendre ses devoirs', null]
];

export default function Utilisateurs() {
  const { user } = useAuth();
  const moi = user?._id || user?.id;
  const [users, setUsers] = useState(null);
  const [choristes, setChoristes] = useState([]);
  const [form, setForm] = useState(null);
  const [filtre, setFiltre] = useState('');

  const charger = () => userService.getAll().then(({ data }) => setUsers(data));
  useEffect(() => { charger(); choristeService.getAll().then(({ data }) => setChoristes(data)); }, []);

  const enregistrer = async (e) => {
    e.preventDefault();
    const { _id, ...data } = form;
    if (_id && !data.password) delete data.password;
    try {
      if (_id) await userService.update(_id, data); else await userService.create(data);
      toast.success(_id ? 'Compte mis à jour' : 'Compte créé. Communiquez l\'email et le mot de passe à la personne.');
      setForm(null); charger();
    } catch (err) { toast.error(err.response?.data?.message || 'Enregistrement impossible'); }
  };

  const supprimer = async (u) => {
    if (!confirm(`Supprimer le compte de ${u.nom} ? La fiche choriste éventuelle est conservée.`)) return;
    try { await userService.remove(u._id); toast.success('Compte supprimé'); charger(); }
    catch (err) { toast.error(err.response?.data?.message || 'Suppression impossible'); }
  };

  // Préremplir depuis une fiche choriste
  const depuisFiche = (id) => {
    const c = choristes.find((x) => x._id === id);
    setForm((f) => ({
      ...f, choristeId: id,
      ...(c && !f._id && { nom: f.nom || [c.prenom, c.nom].filter(Boolean).join(' '), email: f.email || c.email || '', telephone: f.telephone || c.telephone || '' })
    }));
  };

  const responsables = (users || []).filter((u) => u.role === 'responsable' && u.actif !== false);
  const visibles = (users || []).filter((u) => !filtre || u.role === filtre || (filtre === 'dirigeant' && u.role === 'chef'));
  const compte = (r) => (users || []).filter((u) => u.role === r || (r === 'dirigeant' && u.role === 'chef')).length;

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Administration" title="Utilisateurs" subtitle="Comptes d'accès à Chorus et rôle de chacun. Reliez un compte à une fiche choriste pour qu'il puisse rendre ses devoirs.">
        <button onClick={() => setForm({ nom: '', email: '', telephone: '', password: '', role: 'choriste', choristeId: '', delegations: [], chorales: ['Voix'], aussiDirigeant: false })} className="btn-primary"><Plus size={16} /> Nouveau compte</button>
      </PageHeader>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {ROLES_ASSIGNABLES.map((r) => (
          <button key={r} onClick={() => setFiltre(filtre === r ? '' : r)} className={`card card-hover text-left ${filtre === r ? 'ring-1 ring-coral-500/50' : ''}`}>
            <p className="stat-value">{compte(r)}</p>
            <p className="text-sm text-cream-300 mt-1">{compte(r) > 1 ? PLURIELS[r] : ROLE_LABELS[r]}</p>
          </button>
        ))}
      </div>

      {users === null ? <Loader /> : (
        <div className="card p-0 overflow-x-auto">
          <table className="table">
            <thead>
              <tr><th>Personne</th><th>Rôle</th><th>Fiche choriste</th><th>État</th><th className="text-right">Actions</th></tr>
            </thead>
            <tbody>
              {visibles.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="avatar w-9 h-9 text-sm">{initiale(u.nom)}</div>
                      <div className="min-w-0">
                        <p className="font-semibold text-cream-50">{u.nom}{u._id === moi && <span className="text-cream-400 font-normal"> (vous)</span>}</p>
                        <p className="text-xs text-cream-400">{u.email}{u.telephone && ` · ${u.telephone}`}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={roleTag[u.role]}>{ROLE_LABELS[u.role]}</span>
                      {u.role === 'admin' && u.aussiDirigeant && <span className="tag-muted" title="Figure parmi les dirigeants (planning, listes de présence)"><Mic2 size={11} /> Dirige</span>}
                      {(u.delegations || []).map((d) => <span key={d} className="tag-muted"><ClipboardCheck size={11} /> {DELEGATION_LABELS[d] || d}</span>)}
                      {u.role === 'partitions' && (u.chorales || []).map((c) => <span key={c} className="tag-muted">{LIBELLE_CHORALE[c]}</span>)}
                    </div>
                  </td>
                  <td>{u.choristeId ? <span className="text-cream-200 flex items-center gap-1.5"><Link2 size={13} className="text-sage-300" /> {nomComplet(u.choristeId)}</span> : <span className="text-navy-400">Non reliée</span>}</td>
                  <td>{u.actif === false ? <span className="tag-muted">Désactivé</span> : <span className="tag-sage">Actif</span>}</td>
                  <td className="text-right whitespace-nowrap">
                    <button onClick={() => setForm({ _id: u._id, nom: u.nom, email: u.email, telephone: u.telephone || '', password: '', role: u.role === 'chef' ? 'dirigeant' : u.role, choristeId: u.choristeId?._id || '', actif: u.actif !== false, delegations: u.delegations || [], chorales: u.chorales?.length ? u.chorales : ['Voix'], aussiDirigeant: !!u.aussiDirigeant })} className="icon-btn" title="Modifier"><Pencil size={16} /></button>
                    {u._id !== moi && <button onClick={() => supprimer(u)} className="icon-btn-danger" title="Supprimer"><Trash2 size={16} /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <details className="card group">
        <summary className="flex items-center justify-between cursor-pointer list-none">
          <div>
            <h2 className="section-title">Droits par rôle</h2>
            <p className="text-sm text-cream-400">Ce que chaque rôle peut faire dans Chorus.</p>
          </div>
          <ChevronDown size={18} className="text-cream-400 transition-transform group-open:rotate-180" />
        </summary>
        <div className="overflow-x-auto mt-5 -mx-2">
          <table className="table">
            <thead>
              <tr>
                <th />
                {ROLES_ASSIGNABLES.slice().reverse().map((r) => <th key={r} className="text-center whitespace-nowrap">{ROLE_LABELS[r]}</th>)}
              </tr>
            </thead>
            <tbody>
              {DROITS.map(([libelle, permission]) => (
                <tr key={libelle}>
                  <td className="text-cream-200">{libelle}</td>
                  {ROLES_ASSIGNABLES.slice().reverse().map((r) => {
                    const ok = permission ? peut({ role: r }, permission) : ['choriste', 'partitions'].includes(r);
                    return (
                      <td key={r} className="text-center">
                        {ok ? <Check size={16} className="inline text-sage-300" /> : <Minus size={16} className="inline text-navy-500" />}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="hint px-2">La liste de présence peut aussi être confiée à un choriste ou au gestionnaire des partitions.</p>
        </div>
      </details>

      {form && (
        <Modal title={form._id ? 'Modifier le compte' : 'Nouveau compte'} onClose={() => setForm(null)} size="max-w-xl">
          <form onSubmit={enregistrer} className="p-6 space-y-5">
            <div>
              <label className="label">Rôle *</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ROLES_ASSIGNABLES.map((r) => (
                  <button type="button" key={r} onClick={() => setForm({ ...form, role: r })}
                    className={`text-left p-3 rounded-lg border transition-colors ${form.role === r ? 'bg-coral-500/10 border-coral-500/50' : 'border-navy-700 hover:border-navy-500'}`}>
                    <p className={`text-sm font-semibold ${form.role === r ? 'text-coral-200' : 'text-cream-100'}`}>{ROLE_LABELS[r]}</p>
                    <p className="text-xs text-cream-400 mt-0.5 leading-snug">{ROLE_DESCRIPTIONS[r]}</p>
                  </button>
                ))}
              </div>
              {form.role === 'responsable' && responsables.some((u) => u._id !== form._id) && (
                <p className="hint text-gold-300">
                  Dirigeant responsable actuel : {responsables.filter((u) => u._id !== form._id).map((u) => u.nom).join(', ')}. Pensez à lui redonner le rôle « Dirigeant » si la responsabilité change de main.
                </p>
              )}
            </div>
            {form.role === 'partitions' && (
              <div>
                <label className="label">Partitions de quelle chorale ?</label>
                <div className="flex flex-wrap gap-2">
                  {['Voix', 'Instrumentale'].map((c) => {
                    const on = (form.chorales || []).includes(c);
                    return (
                      <button type="button" key={c} className={on ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}
                        onClick={() => { const l = on ? form.chorales.filter((x) => x !== c) : [...(form.chorales || []), c]; setForm({ ...form, chorales: l.length ? l : [c] }); }}>
                        {LIBELLE_CHORALE[c]}
                      </button>
                    );
                  })}
                </div>
                <p className="hint">Il classe les partitions et reçoit les demandes de cette chorale ; il peut publier ses cantiques chantés ou joués.</p>
              </div>
            )}
            {(['choriste', 'partitions'].includes(form.role) ? DELEGATIONS_MEMBRE : ['dirigeant', 'chef'].includes(form.role) ? DELEGATIONS_DIRIGEANT : []).map((d) => (
              <label key={d} className="flex items-start gap-3 surface p-3 cursor-pointer">
                <input type="checkbox" className="mt-1" checked={(form.delegations || []).includes(d)}
                  onChange={(e) => setForm({ ...form, delegations: e.target.checked ? [...new Set([...(form.delegations || []), d])] : (form.delegations || []).filter((x) => x !== d) })} />
                <span>
                  <span className="text-sm font-semibold text-cream-50">{DELEGATION_LABELS[d]}</span>
                  <span className="block text-xs text-cream-400">{d === 'planning-instru'
                    ? 'Organise le planning de la chorale instrumentale (samedi 14h00 – 15h30, dimanche après le culte) et peut désigner un instrumentiste pour le pointage.'
                    : 'Peut faire la liste de présence. Le dirigeant responsable peut aussi confier ou retirer cette tâche depuis « Équipe des dirigeants ».'}</span>
                </span>
              </label>
            ))}
            {form.role === 'admin' && (
              <label className="flex items-start gap-3 surface p-3 cursor-pointer">
                <input type="checkbox" className="mt-1" checked={!!form.aussiDirigeant}
                  onChange={(e) => setForm({ ...form, aussiDirigeant: e.target.checked })} />
                <span>
                  <span className="text-sm font-semibold text-cream-50">Dirige aussi la chorale</span>
                  <span className="block text-xs text-cream-400">L'administrateur figure alors parmi les dirigeants : il peut être affecté au planning et indiqué comme dirigeant d'une séance.</span>
                </span>
              </label>
            )}
            <div>
              <label className="label">Fiche choriste liée</label>
              <select className="input" value={form.choristeId} onChange={(e) => depuisFiche(e.target.value)}>
                <option value="">— Aucune —</option>
                {choristes.map((c) => <option key={c._id} value={c._id}>{nomComplet(c)}{c.pupitre ? ` · ${c.pupitre}` : c.instrument ? ` · ${c.instrument}` : ''}</option>)}
              </select>
              <p className="hint">Indispensable pour qu'un choriste puisse rendre ses devoirs.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Nom affiché *</label>
                <input className="input" required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
              </div>
              <div>
                <label className="label">Téléphone</label>
                <input className="input" value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} placeholder="+243 …" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Email de connexion *</label>
                <input type="email" className="input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <label className="label flex items-center gap-1.5"><KeyRound size={12} /> {form._id ? 'Nouveau mot de passe' : 'Mot de passe *'}</label>
                <input type="text" className="input" minLength={6} required={!form._id} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={form._id ? 'Laisser vide pour ne pas changer' : '6 caractères minimum'} />
              </div>
            </div>
            {form._id && form._id !== moi && (
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={form.actif} onChange={(e) => setForm({ ...form, actif: e.target.checked })} />
                <span className="text-sm text-cream-200">Compte actif (décocher pour bloquer la connexion)</span>
              </label>
            )}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setForm(null)} className="btn-secondary flex-1 justify-center">Annuler</button>
              <button type="submit" className="btn-primary flex-1 justify-center"><ShieldCheck size={16} /> Enregistrer</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
