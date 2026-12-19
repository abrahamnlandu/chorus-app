import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Music2, Mic2, Send, Pencil, Trash2, Plus, X, ChevronUp, ChevronDown, Search, FileText, Printer, CalendarClock } from 'lucide-react';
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
import { peut, estDirigeant } from '../utils/roles';
import { typeTag, formatDate } from '../theme';
import { imprimer, texteListe } from '../utils/impression';

const EXTERNE = '__externe__';
const idDe = (v) => (v && typeof v === 'object' ? v._id : v) || '';
const titreSeance = (s) => `${s.titre || s.type} — ${formatDate(s.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`;
const libelleChant = (c) => (c.numero ? `${c.numero}. ${c.titre}` : c.titre);
const dirigeantCR = (cr) => cr?.dirigeant?.nom || (cr?.dirigeantExterne ? `${cr.dirigeantExterne} (invité)` : '');
const chantsCR = (cr) => [...(cr.chants || []).map(libelleChant), ...(cr.autresChants || [])];

/** Formulaire du gestionnaire des partitions : cantiques chantés et dirigeant de la séance */
function FormCompteRendu({ seance, onClose, onPublie }) {
  const cr = seance.compteRendu?.publieLe ? seance.compteRendu : null;
  const [repertoire, setRepertoire] = useState([]);
  const [dirigeants, setDirigeants] = useState([]);
  const [chants, setChants] = useState(() => (cr ? cr.chants : seance.chants || []).map((c) => ({ _id: c._id, titre: c.titre, numero: c.numero })));
  const [autres, setAutres] = useState((cr?.autresChants || []).join('\n'));
  const dirigeantInitial = idDe(cr?.dirigeant) || idDe(seance.dirigeantPresence) || (!seance.dirigeantExternePresence && idDe(seance.dirigeant)) || '';
  const externeInitial = cr ? cr.dirigeantExterne || '' : seance.dirigeantExternePresence || '';
  const [dirigeant, setDirigeant] = useState(externeInitial && !dirigeantInitial ? EXTERNE : dirigeantInitial);
  const [externe, setExterne] = useState(externeInitial);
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
      .filter((c) => !chants.some((x) => x._id === c._id))
      .filter((c) => `${c.numero || ''} ${c.titre}`.toLowerCase().includes(t))
      .slice(0, 8);
  }, [q, repertoire, chants]);

  const ajouter = (c) => { setChants((l) => [...l, { _id: c._id, titre: c.titre, numero: c.numero }]); setQ(''); };
  const deplacer = (i, d) => setChants((l) => {
    const n = [...l];
    [n[i], n[i + d]] = [n[i + d], n[i]];
    return n;
  });

  const publier = async (e) => {
    e.preventDefault();
    const autresChants = autres.split('\n').map((x) => x.trim()).filter(Boolean);
    if (!chants.length && !autresChants.length) return toast.error('Indiquez au moins un cantique chanté');
    if (dirigeant === EXTERNE && !externe.trim()) return toast.error('Indiquez le nom du dirigeant invité');
    setEnvoi(true);
    try {
      await planningService.publierCompteRendu(seance._id, {
        chants: chants.map((c) => c._id),
        autresChants,
        dirigeant: dirigeant && dirigeant !== EXTERNE ? dirigeant : null,
        dirigeantExterne: dirigeant === EXTERNE ? externe.trim() : '',
        remarques
      });
      toast.success(cr ? 'Liste mise à jour' : 'Liste publiée : elle est annoncée dans la discussion de la chorale');
      onPublie();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Publication impossible');
    } finally { setEnvoi(false); }
  };

  return (
    <Modal title={cr ? 'Modifier les cantiques chantés' : 'Publier les cantiques chantés'} onClose={onClose} size="max-w-2xl">
      <form onSubmit={publier} className="p-6 space-y-5">
        <div className="surface p-3 flex items-center gap-3">
          <span className={typeTag[seance.type] || 'tag-muted'}>{seance.type}</span>
          <p className="text-sm font-semibold text-cream-50 first-letter:uppercase">{titreSeance(seance)}</p>
        </div>

        <div>
          <label className="label flex items-center gap-1.5"><Mic2 size={13} /> {seance.type === 'Culte' ? 'Service dirigé par' : 'Répétition conduite par'}</label>
          <select className="input" value={dirigeant} onChange={(e) => setDirigeant(e.target.value)}>
            <option value="">— Non précisé —</option>
            {dirigeants.map((d) => <option key={d._id} value={d._id}>{d.nom}</option>)}
            <option value={EXTERNE}>Dirigeant invité (hors Chorus)…</option>
          </select>
          {dirigeant === EXTERNE && <input className="input mt-2" placeholder="Nom du dirigeant invité" value={externe} onChange={(e) => setExterne(e.target.value)} />}
          {seance.dirigeant && <p className="hint">Prévu au planning : {seance.dirigeant.nom}{seance.dirigeantPresence && ` · noté sur la liste de présence : ${seance.dirigeantPresence.nom}`}</p>}
        </div>

        <div>
          <label className="label">Cantiques chantés, dans l'ordre</label>
          {chants.length === 0 && <p className="text-sm text-cream-400 mb-2">Aucun cantique pour l'instant : cherchez-les dans le répertoire ci-dessous.</p>}
          <ol className="space-y-1.5 mb-3">
            {chants.map((c, i) => (
              <li key={c._id} className="surface flex items-center gap-2 p-2 pl-3">
                <span className="text-xs text-cream-400 w-5 text-right tabular-nums">{i + 1}.</span>
                <span className="flex-1 text-sm text-cream-50 truncate">{libelleChant(c)}</span>
                <button type="button" onClick={() => deplacer(i, -1)} disabled={i === 0} className="icon-btn p-1 disabled:opacity-30" aria-label="Monter"><ChevronUp size={15} /></button>
                <button type="button" onClick={() => deplacer(i, 1)} disabled={i === chants.length - 1} className="icon-btn p-1 disabled:opacity-30" aria-label="Descendre"><ChevronDown size={15} /></button>
                <button type="button" onClick={() => setChants((l) => l.filter((x) => x._id !== c._id))} className="icon-btn-danger p-1" aria-label="Retirer"><X size={15} /></button>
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
        </div>

        <div>
          <label className="label">Autres cantiques (hors répertoire)</label>
          <textarea className="input" rows={2} value={autres} onChange={(e) => setAutres(e.target.value)} placeholder="Un cantique par ligne" />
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
  const publie = peut(user, 'seances.publier');
  const [data, setData] = useState(null);
  const [type, setType] = useState('');
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);
  const [texte, setTexte] = useState(null);

  const charger = useCallback(() => {
    planningService.comptesRendus({ limite: 100 }).then(({ data: d }) => setData(d)).catch(() => setData({ publies: [] }));
  }, []);
  useEffect(() => { charger(); }, [charger]);

  const visibles = useMemo(() => (data?.publies || []).filter((s) => {
    if (type && s.type !== type) return false;
    if (!q.trim()) return true;
    const t = q.trim().toLowerCase();
    return chantsCR(s.compteRendu).some((c) => c.toLowerCase().includes(t)) || dirigeantCR(s.compteRendu).toLowerCase().includes(t);
  }), [data, type, q]);

  const retirer = async (s) => {
    if (!confirm(`Retirer la liste des cantiques chantés de la ${s.titre || s.type} ?`)) return;
    try { await planningService.retirerCompteRendu(s._id); toast.success('Liste retirée'); charger(); rafraichir(); }
    catch (err) { toast.error(err.response?.data?.message || 'Action impossible'); }
  };

  const texteSeance = (s) => texteListe({
    titre: `Cantiques chantés — ${titreSeance(s)}`,
    sousTitre: dirigeantCR(s.compteRendu) ? `Dirigé par ${dirigeantCR(s.compteRendu)}` : '',
    groupes: [[null, chantsCR(s.compteRendu)]]
  }) + (s.compteRendu.remarques ? `\n\n${s.compteRendu.remarques}` : '');

  const imprimerTout = () => imprimer({
    titre: 'Cantiques chantés',
    sousTitre: `${visibles.length} séance${visibles.length > 1 ? 's' : ''}${type ? ` · ${type === 'Culte' ? 'cultes' : 'répétitions'}` : ''}`,
    colonnes: [{ label: 'Cantique' }],
    numerotationParBloc: true,
    blocs: visibles.map((s) => ({
      titre: titreSeance(s),
      detail: dirigeantCR(s.compteRendu) ? `Dirigé par ${dirigeantCR(s.compteRendu)}` : '',
      lignes: chantsCR(s.compteRendu).map((c) => [c])
    }))
  });

  if (data === null) return <Loader />;
  const aPublier = data.aPublier || [];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Musique"
        title="Cantiques chantés"
        subtitle="Après chaque répétition et chaque culte, le gestionnaire des partitions publie les cantiques chantés et le dirigeant qui a conduit la séance."
      >
        <button onClick={imprimerTout} disabled={!visibles.length} className="btn-secondary"><Printer size={16} /> Imprimer / PDF</button>
      </PageHeader>

      {publie && aPublier.length > 0 && (
        <section className="card border-gold-400/30">
          <div className="flex items-center gap-3 mb-4">
            <div className="tile-gold w-9 h-9"><CalendarClock size={16} /></div>
            <div>
              <h2 className="section-title">À publier</h2>
              <p className="text-xs text-cream-400">Séances des trois dernières semaines sans liste de cantiques</p>
            </div>
          </div>
          <ul className="divide-y divide-navy-800">
            {aPublier.map((s) => (
              <li key={s._id} className="flex flex-wrap items-center gap-3 py-3">
                <span className={typeTag[s.type] || 'tag-muted'}>{s.type}</span>
                <div className="flex-1 min-w-[12rem]">
                  <p className="text-sm font-semibold text-cream-50 first-letter:uppercase">{titreSeance(s)}</p>
                  <p className="text-xs text-cream-400">
                    {s.dirigeantPresence ? `Dirigée par ${s.dirigeantPresence.nom} (liste de présence)` : s.dirigeant ? `Prévu : ${s.dirigeant.nom}` : 'Dirigeant non affecté'}
                    {s.chants?.length > 0 && ` · ${s.chants.length} cantique${s.chants.length > 1 ? 's' : ''} prévu${s.chants.length > 1 ? 's' : ''}`}
                  </p>
                </div>
                <button onClick={() => setForm(s)} className="btn-primary btn-sm"><Send size={14} /> Publier</button>
              </li>
            ))}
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
          text={publie ? 'Après une répétition ou un culte, publiez les cantiques chantés depuis la section « À publier ».' : 'Le gestionnaire des partitions publie ici les cantiques chantés après chaque séance.'} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibles.map((s) => {
            const cr = s.compteRendu;
            return (
              <article key={s._id} className="card flex flex-col">
                <div className="flex items-start gap-3">
                  <span className={typeTag[s.type] || 'tag-muted'}>{s.type}</span>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-cream-50">{s.titre || s.type}</h3>
                    <p className="text-xs text-cream-400 capitalize">{formatDate(s.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-cream-200 flex items-center gap-2">
                  <Mic2 size={14} className="text-coral-300" />
                  {dirigeantCR(cr) ? <>Dirigé par <strong className="text-cream-50">{dirigeantCR(cr)}</strong></> : <span className="text-cream-400">Dirigeant non précisé</span>}
                </p>
                <ol className="mt-4 space-y-1.5 flex-1">
                  {(cr.chants || []).map((c, i) => (
                    <li key={c._id} className="flex gap-2 text-sm">
                      <span className="text-cream-400 w-5 text-right tabular-nums">{i + 1}.</span>
                      <Link to={`/chants/${c._id}`} className="text-cream-100 hover:text-coral-300">{libelleChant(c)}</Link>
                    </li>
                  ))}
                  {(cr.autresChants || []).map((t, i) => (
                    <li key={`a${i}`} className="flex gap-2 text-sm">
                      <span className="text-cream-400 w-5 text-right tabular-nums">{(cr.chants?.length || 0) + i + 1}.</span>
                      <span className="text-cream-100">{t} <span className="text-xs text-cream-400">(hors répertoire)</span></span>
                    </li>
                  ))}
                </ol>
                {cr.remarques && <p className="mt-3 text-sm text-cream-300 italic whitespace-pre-line">{cr.remarques}</p>}
                <div className="mt-4 pt-3 border-t border-navy-800 flex items-center gap-2">
                  <p className="text-xs text-cream-400 flex-1">Publié par {cr.publiePar?.nom || '—'}</p>
                  <button onClick={() => setTexte(s)} className="icon-btn" title="Exporter en texte (WhatsApp, email)"><FileText size={15} /></button>
                  {publie && <button onClick={() => setForm(s)} className="icon-btn" title="Modifier"><Pencil size={15} /></button>}
                  {publie && <button onClick={() => retirer(s)} className="icon-btn-danger" title="Retirer"><Trash2 size={15} /></button>}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {form && <FormCompteRendu seance={form} onClose={() => setForm(null)} onPublie={() => { setForm(null); charger(); rafraichir(); }} />}
      {texte && <PartageTexte titre={`Cantiques chantés — ${texte.titre || texte.type}`} texte={texteSeance(texte)} onClose={() => setTexte(null)} />}
    </div>
  );
}
