import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, GraduationCap, CalendarClock, Music, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { devoirService } from '../services/devoirService';
import { chantService } from '../services/chantService';
import { audioService } from '../services/audioService';
import { useAuth } from '../context/AuthContext';
import { isDirection } from '../utils/roles';
import { PageHeader, EmptyState } from '../components/ui';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import { statutTag, formatDate, isoJour } from '../theme';

export const CIBLES = ['Tous', 'Soprano', 'Alto', 'Tenor', 'Basse', 'Instruments'];

const echeance = (d) => {
  if (!d) return { texte: 'Sans date limite', ton: 'text-cream-400' };
  const jours = Math.ceil((new Date(d) - new Date(isoJour())) / 86400000);
  if (jours < 0) return { texte: `Échéance dépassée (${formatDate(d, { day: 'numeric', month: 'long' })})`, ton: 'text-rose-300' };
  if (jours === 0) return { texte: 'À rendre aujourd\'hui', ton: 'text-coral-300' };
  if (jours === 1) return { texte: 'À rendre demain', ton: 'text-coral-300' };
  return { texte: `À rendre avant le ${formatDate(d, { day: 'numeric', month: 'long' })}`, ton: jours <= 3 ? 'text-gold-300' : 'text-cream-400' };
};

/** Statut d'un devoir du point de vue du choriste */
const monStatut = (d) => {
  const s = d.maSoumission;
  if (!s) return d.statut === 'Clôturé' ? 'Non rendu' : 'À rendre';
  if (s.statut === 'À corriger') return 'Envoyé';
  return s.statut;
};
const tonChoriste = { 'À rendre': 'tag-coral', 'Envoyé': 'tag-sky', 'Validé': 'tag-sage', 'À reprendre': 'tag-rose', 'Non rendu': 'tag-muted' };

export default function Devoirs() {
  const { user } = useAuth();
  const direction = isDirection(user);
  const [params, setParams] = useSearchParams();
  const [devoirs, setDevoirs] = useState(null);
  const [form, setForm] = useState(null);

  const charger = () => devoirService.getAll().then(({ data }) => setDevoirs(data)).catch(() => setDevoirs([]));
  useEffect(() => { charger(); }, []);
  useEffect(() => {
    if (params.get('nouveau') && direction) { setForm(nouveauDevoir()); setParams({}, { replace: true }); }
  }, [params, direction, setParams]);

  const ouverts = (devoirs || []).filter((d) => d.statut === 'Ouvert');
  const clos = (devoirs || []).filter((d) => d.statut === 'Clôturé');

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Musique"
        title="Devoirs"
        subtitle={direction
          ? 'Donnez une consigne : chaque choriste s\'enregistre et vous envoie son audio, que vous corrigez ensuite.'
          : 'Les consignes du dirigeant. Enregistrez-vous et envoyez votre audio : il vous répondra par une correction.'}
      >
        {direction && <button onClick={() => setForm(nouveauDevoir())} className="btn-primary"><Plus size={16} /> Donner un devoir</button>}
      </PageHeader>

      {devoirs === null ? <Loader /> : devoirs.length === 0 ? (
        <EmptyState icon={GraduationCap} title="Aucun devoir pour le moment"
          text={direction ? 'Un devoir permet de vérifier que chacun maîtrise sa partie avant la répétition.' : 'Vous serez averti dès que le dirigeant donnera une consigne.'}>
          {direction && <button onClick={() => setForm(nouveauDevoir())} className="btn-primary"><Plus size={16} /> Donner un devoir</button>}
        </EmptyState>
      ) : (
        <>
          {[['En cours', ouverts], ['Clôturés', clos]].map(([titre, liste]) => liste.length > 0 && (
            <section key={titre}>
              <h2 className="section-title mb-4">{titre} <span className="text-sm font-sans text-cream-400">({liste.length})</span></h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {liste.map((d) => direction ? <CarteDirigeant key={d._id} d={d} /> : <CarteChoriste key={d._id} d={d} />)}
              </div>
            </section>
          ))}
        </>
      )}

      {form && <FormulaireDevoir initial={form} onClose={() => setForm(null)} onSaved={() => { setForm(null); charger(); }} />}
    </div>
  );
}

const nouveauDevoir = () => ({ titre: '', consignes: '', chant: '', audioReference: '', pupitres: ['Tous'], dateLimite: '' });

function CarteDirigeant({ d }) {
  const c = d.compteur || {};
  const e = echeance(d.dateLimite);
  return (
    <Link to={`/devoirs/${d._id}`} className="card card-hover group">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-cream-50 text-lg leading-snug">{d.titre}</p>
          <p className={`text-sm mt-1 flex items-center gap-1.5 ${d.statut === 'Clôturé' ? 'text-cream-400' : e.ton}`}><CalendarClock size={14} /> {d.statut === 'Clôturé' ? 'Clôturé' : e.texte}</p>
        </div>
        <ChevronRight size={18} className="text-navy-500 group-hover:text-coral-400 shrink-0 mt-1 transition-colors" />
      </div>
      {d.chant && <p className="text-sm text-cream-300 mt-3 flex items-center gap-1.5"><Music size={14} className="text-coral-400" /> {d.chant.titre}</p>}
      <div className="flex flex-wrap gap-1.5 mt-3">{(d.pupitres?.length ? d.pupitres : ['Tous']).map((p) => <span key={p} className="tag-muted">{p}</span>)}</div>
      <div className="grid grid-cols-4 gap-2 mt-5 pt-4 border-t border-navy-700/50 text-center">
        {[['Rendus', c.total, 'text-cream-50'], ['À corriger', c['À corriger'], 'text-gold-300'], ['À reprendre', c['À reprendre'], 'text-rose-300'], ['Validés', c['Validé'], 'text-sage-300']].map(([l, n, ton]) => (
          <div key={l}>
            <p className={`font-display text-xl font-semibold tabular-nums ${ton}`}>{n || 0}</p>
            <p className="text-[11px] text-cream-400">{l}</p>
          </div>
        ))}
      </div>
    </Link>
  );
}

function CarteChoriste({ d }) {
  const st = monStatut(d);
  const e = echeance(d.dateLimite);
  return (
    <Link to={`/devoirs/${d._id}`} className={`card card-hover group ${st === 'À rendre' || st === 'À reprendre' ? 'ring-1 ring-coral-500/30' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold text-cream-50 text-lg leading-snug">{d.titre}</p>
        <span className={tonChoriste[st]}>{st}</span>
      </div>
      <p className="text-sm text-cream-300 mt-2 line-clamp-2">{d.consignes}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-4 text-sm">
        {d.chant && <span className="text-cream-300 flex items-center gap-1.5"><Music size={14} className="text-coral-400" /> {d.chant.titre}</span>}
        {d.statut === 'Ouvert' && <span className={`flex items-center gap-1.5 ${e.ton}`}><CalendarClock size={14} /> {e.texte}</span>}
      </div>
      {d.maSoumission?.correction?.commentaire && (
        <p className="mt-4 pt-3 border-t border-navy-700/50 text-sm text-cream-200 italic line-clamp-2">« {d.maSoumission.correction.commentaire} »</p>
      )}
    </Link>
  );
}

export function FormulaireDevoir({ initial, onClose, onSaved }) {
  const [f, setF] = useState({ ...initial, dateLimite: initial.dateLimite ? String(initial.dateLimite).slice(0, 10) : '' });
  const [chants, setChants] = useState([]);
  const [audios, setAudios] = useState([]);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    chantService.getAll().then(({ data }) => setChants(data));
    audioService.getAll().then(({ data }) => setAudios(data));
  }, []);

  const audiosDuChant = f.chant ? audios.filter((a) => (a.chantId?._id || a.chantId) === f.chant) : audios;

  const basculer = (p) => {
    if (p === 'Tous') return setF({ ...f, pupitres: ['Tous'] });
    const sans = f.pupitres.filter((x) => x !== 'Tous');
    const suivant = sans.includes(p) ? sans.filter((x) => x !== p) : [...sans, p];
    setF({ ...f, pupitres: suivant.length ? suivant : ['Tous'] });
  };

  const enregistrer = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    const payload = { ...f, dateLimite: f.dateLimite || null };
    try {
      if (f._id) await devoirService.update(f._id, payload); else await devoirService.create(payload);
      toast.success(f._id ? 'Devoir mis à jour' : 'Devoir publié pour les choristes concernés');
      onSaved();
    } catch (err) { toast.error(err.response?.data?.message || 'Enregistrement impossible'); }
    finally { setEnvoi(false); }
  };

  return (
    <Modal title={f._id ? 'Modifier le devoir' : 'Donner un devoir'} onClose={onClose} size="max-w-2xl">
      <form onSubmit={enregistrer} className="p-6 space-y-5">
        <div>
          <label className="label">Titre *</label>
          <input className="input" required value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} placeholder="Ex. Partie alto du refrain, cantique n° 45" />
        </div>
        <div>
          <label className="label">Consignes *</label>
          <textarea className="input" rows="5" required value={f.consignes} onChange={(e) => setF({ ...f, consignes: e.target.value })}
            placeholder={'Ex. Chantez le refrain et le deuxième couplet, sans accompagnement.\nRespectez la tonalité de l\'audio de référence.'} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Cantique</label>
            <select className="input" value={f.chant || ''} onChange={(e) => setF({ ...f, chant: e.target.value, audioReference: '' })}>
              <option value="">— Aucun —</option>
              {chants.map((c) => <option key={c._id} value={c._id}>{c.numero ? `n° ${c.numero} · ` : ''}{c.titre}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Audio de référence</label>
            <select className="input" value={f.audioReference || ''} onChange={(e) => setF({ ...f, audioReference: e.target.value })}>
              <option value="">— Aucun —</option>
              {audiosDuChant.map((a) => <option key={a._id} value={a._id}>{a.titre}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="label">Pour qui</label>
          <div className="flex flex-wrap gap-2">
            {CIBLES.map((p) => {
              const actif = f.pupitres.includes(p);
              return (
                <button type="button" key={p} onClick={() => basculer(p)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${actif ? 'bg-coral-500/15 border-coral-500/50 text-coral-200' : 'border-navy-700 text-cream-300 hover:border-navy-500'}`}>
                  {p === 'Tous' ? 'Toute la chorale' : p}
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Date limite</label>
            <input type="date" className="input" value={f.dateLimite} onChange={(e) => setF({ ...f, dateLimite: e.target.value })} />
          </div>
          {f._id && (
            <div>
              <label className="label">État</label>
              <select className="input" value={f.statut} onChange={(e) => setF({ ...f, statut: e.target.value })}>
                <option value="Ouvert">Ouvert : les choristes peuvent rendre</option>
                <option value="Clôturé">Clôturé : plus de rendu possible</option>
              </select>
            </div>
          )}
        </div>
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Annuler</button>
          <button type="submit" disabled={envoi} className="btn-primary flex-1 justify-center">{f._id ? 'Enregistrer' : 'Publier le devoir'}</button>
        </div>
      </form>
    </Modal>
  );
}

export { echeance, statutTag };
