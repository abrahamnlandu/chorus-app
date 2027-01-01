import { useState } from 'react';
import { Mic2, Guitar, Check, GraduationCap } from 'lucide-react';
import { choristeService } from '../services/choristeService';
import toast from 'react-hot-toast';
import Modal from './Modal';
import { PUPITRES, ETATS_CIVILS, FONCTIONS, INSTRUMENTS, FONCTIONS_DIRIGEANTS, sectionsDe, apprentissageDe, age, trancheAge } from '../theme';

export default function ChoristeForm({ choriste, onClose, onSaved }) {
  const [form, setForm] = useState({
    genre: choriste?.genre || 'Frère',
    nom: choriste?.nom || '',
    prenom: choriste?.prenom || '',
    sections: choriste ? sectionsDe(choriste) : ['Voix'],
    pupitre: choriste?.pupitre || (choriste && !sectionsDe(choriste).includes('Voix') ? '' : 'Soprano'),
    apprentissage: choriste ? apprentissageDe(choriste) : [],
    instrument: choriste?.instrument || '',
    etatCivil: choriste?.etatCivil || 'Célibataire',
    fonction: choriste?.fonction || 'Choriste',
    telephone: choriste?.telephone || '',
    email: choriste?.email || '',
    adresse: choriste?.adresse || '',
    dateNaissance: choriste?.dateNaissance?.slice(0, 10) || '',
    actif: choriste?.actif ?? true,
    notes: choriste?.notes || ''
  });
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const dirigeant = FONCTIONS_DIRIGEANTS.includes(form.fonction);
  const voix = form.sections.includes('Voix');
  const instrumentale = form.sections.includes('Instrumentale');
  const apprenantVoix = voix && form.apprentissage.includes('Voix');
  const basculerApprenant = (v) => {
    const a = form.apprentissage.includes(v) ? form.apprentissage.filter((x) => x !== v) : [...form.apprentissage, v];
    setForm({ ...form, apprentissage: a, pupitre: v === 'Voix' && !a.includes('Voix') ? (form.pupitre || 'Soprano') : form.pupitre });
  };

  const basculerSection = (v) => {
    if (dirigeant) return;
    const actif = form.sections.includes(v);
    if (actif && form.sections.length === 1) return toast.error('Un membre appartient au moins à une chorale');
    const sections = actif ? form.sections.filter((x) => x !== v) : [...form.sections, v];
    setForm({
      ...form,
      sections,
      apprentissage: form.apprentissage.filter((x) => sections.includes(x)),
      pupitre: sections.includes('Voix') ? (form.pupitre || 'Soprano') : '',
      fonction: !sections.includes('Voix') && form.fonction === 'Choriste' ? 'Instrumentiste' : form.fonction
    });
  };

  const changerFonction = (e) => {
    const fonction = e.target.value;
    const estDirigeant = FONCTIONS_DIRIGEANTS.includes(fonction);
    setForm({
      ...form,
      fonction,
      sections: estDirigeant ? ['Voix', 'Instrumentale'] : form.sections,
      apprentissage: estDirigeant ? [] : form.apprentissage,
      pupitre: estDirigeant ? (form.pupitre || 'Soprano') : form.pupitre
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (choriste) {
        await choristeService.update(choriste._id, form);
        toast.success('Fiche mise à jour');
      } else {
        await choristeService.create(form);
        toast.success('Choriste ajouté');
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Enregistrement impossible');
    } finally {
      setLoading(false);
    }
  };

  const tranche = trancheAge(form.dateNaissance);

  return (
    <Modal title={choriste ? 'Modifier la fiche' : 'Nouveau choriste'} onClose={onClose} size="max-w-2xl">
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        {/* Section */}
        <div>
          <label className="label">Chorales</label>
          <div className="grid grid-cols-2 gap-2">
            {[['Voix', 'Chorale voix', Mic2], ['Instrumentale', 'Chorale instrumentale', Guitar]].map(([v, l, Icon]) => {
              const actif = form.sections.includes(v);
              return (
                <button type="button" key={v} onClick={() => basculerSection(v)} aria-pressed={actif} disabled={dirigeant}
                  className={`flex items-center gap-3 p-3 rounded-lg border transition-colors disabled:cursor-not-allowed ${actif ? 'bg-coral-500/10 border-coral-500/50 text-coral-200' : 'border-navy-700 text-cream-300 hover:border-navy-500'}`}>
                  <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${actif ? 'bg-coral-500 border-coral-500 text-navy-950' : 'border-navy-500'}`}>{actif && <Check size={13} strokeWidth={3} />}</span>
                  <Icon size={18} /> <span className="text-sm font-semibold">{l}</span>
                </button>
              );
            })}
          </div>
          <p className="hint">
            {dirigeant
              ? 'Les dirigeants appartiennent d\'office aux deux chorales.'
              : 'Cochez les deux si ce membre chante et joue aussi dans la chorale instrumentale.'}
          </p>
          {!dirigeant && (
            <div className="mt-3 rounded-lg border border-navy-700 p-3 space-y-2">
              <p className="text-sm font-semibold text-cream-100 flex items-center gap-2"><GraduationCap size={16} className="text-gold-300" /> Apprenant</p>
              {form.sections.map((v) => (
                <label key={v} className="flex items-start gap-2 text-sm text-cream-300 cursor-pointer">
                  <input type="checkbox" className="mt-0.5 accent-coral-500" checked={form.apprentissage.includes(v)} onChange={() => basculerApprenant(v)} />
                  <span>Encadré dans l'apprentissage avant de rejoindre la <span className="text-cream-100">{v === 'Voix' ? 'chorale voix' : 'chorale instrumentale'}</span></span>
                </label>
              ))}
            </div>
          )}
        </div>

        <fieldset className="space-y-4">
          <legend className="eyebrow mb-3">Identité</legend>
          <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr_1fr] gap-4">
            <div>
              <label className="label">Genre</label>
              <select className="input" value={form.genre} onChange={set('genre')}>
                <option>Frère</option>
                <option>Sœur</option>
              </select>
            </div>
            <div>
              <label className="label">Nom *</label>
              <input className="input" value={form.nom} onChange={set('nom')} required />
            </div>
            <div>
              <label className="label">Prénom</label>
              <input className="input" value={form.prenom} onChange={set('prenom')} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Date de naissance</label>
              <input type="date" className="input" value={form.dateNaissance} onChange={set('dateNaissance')} />
              {tranche && <p className="hint">{age(form.dateNaissance)} ans · catégorie <span className="text-cream-200">{tranche}</span></p>}
            </div>
            <div>
              <label className="label">État civil</label>
              <select className="input" value={form.etatCivil} onChange={set('etatCivil')}>
                {ETATS_CIVILS.map((e) => <option key={e}>{e}</option>)}
              </select>
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="eyebrow mb-3">Dans la chorale</legend>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">Pupitre {voix && !apprenantVoix ? '*' : ''}</label>
              <select className="input" value={form.pupitre} onChange={set('pupitre')} required={voix && !apprenantVoix} disabled={!voix}>
                {!voix && <option value="">— Chorale voix seulement —</option>}
                {apprenantVoix && <option value="">— Pas encore attribué —</option>}
                {PUPITRES.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Instrument</label>
              <input className="input" list="instruments" value={form.instrument} onChange={set('instrument')} placeholder={instrumentale ? 'Ex. Violon' : 'Facultatif'} />
              <datalist id="instruments">{INSTRUMENTS.map((i) => <option key={i} value={i} />)}</datalist>
            </div>
            <div>
              <label className="label">Fonction</label>
              <select className="input" value={form.fonction} onChange={changerFonction}>
                {FONCTIONS.map((f) => <option key={f}>{f}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Statut</label>
            <div className="segmented">
              <button type="button" onClick={() => setForm({ ...form, actif: true })} className={`segment ${form.actif ? 'segment-active' : ''}`}>Actif</button>
              <button type="button" onClick={() => setForm({ ...form, actif: false })} className={`segment ${!form.actif ? 'segment-active' : ''}`}>Inactif</button>
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="eyebrow mb-3">Coordonnées</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Téléphone</label>
              <input className="input" value={form.telephone} onChange={set('telephone')} placeholder="+243 …" />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" value={form.email} onChange={set('email')} />
            </div>
          </div>
          <div>
            <label className="label">Adresse</label>
            <input className="input" value={form.adresse} onChange={set('adresse')} placeholder="Commune, quartier, avenue" />
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="input" rows="3" value={form.notes} onChange={set('notes')} />
          </div>
        </fieldset>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Annuler</button>
          <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
            {loading ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
