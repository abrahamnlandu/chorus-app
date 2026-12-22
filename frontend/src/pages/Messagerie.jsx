import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, PenSquare, Search, Lock, Trash2, CalendarDays, X, Inbox, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
import { conversationService } from '../services/conversationService';
import { useAuth } from '../context/AuthContext';
import { useActivite } from '../context/ActiviteContext';
import { PageHeader } from '../components/ui';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import { initiale, nomComplet, formatDate } from '../theme';
import { roleLabel } from '../utils/roles';
import { ZoneSaisie, jourLabel, heure } from '../components/Discussion';

const quand = (d) => {
  const x = new Date(d);
  return x.toDateString() === new Date().toDateString() ? heure(d) : x.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};
const libelleSeance = (s) => `${s.titre || s.type} · ${formatDate(s.date, { weekday: 'long', day: 'numeric', month: 'long' })}`;

/** Choix du destinataire : responsable, dirigeants programmés, et tous les membres pour un dirigeant */
function NouveauMessage({ onChoisir, onClose }) {
  const [c, setC] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => { conversationService.contacts().then(({ data }) => setC(data)).catch(() => setC({ responsables: [], programmes: [] })); }, []);
  const membres = useMemo(() => (c?.membres || []).filter((u) =>
    !q || `${u.nom} ${u.choristeId ? nomComplet(u.choristeId) : ''}`.toLowerCase().includes(q.toLowerCase())), [c, q]);

  const Ligne = ({ u, detail, seance }) => (
    <button type="button" onClick={() => onChoisir(u._id, seance)} className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-navy-800 text-left transition-colors">
      <div className="avatar w-9 h-9 text-sm">{initiale(u.nom)}</div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-cream-50 truncate">{u.nom}</p>
        <p className="text-xs text-cream-400 truncate">{detail}</p>
      </div>
    </button>
  );

  return (
    <Modal title="Nouveau message privé" onClose={onClose} size="max-w-lg">
      <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
        {c === null ? <Loader /> : (
          <>
            <section>
              <h3 className="eyebrow mb-2">Dirigeant responsable</h3>
              {c.responsables.length === 0
                ? <p className="text-sm text-cream-400">Aucun dirigeant responsable n'est désigné.</p>
                : c.responsables.map((u) => <Ligne key={u._id} u={u} detail="Organisation de la chorale, questions générales" />)}
            </section>
            <section>
              <h3 className="eyebrow mb-2">Dirigeants programmés</h3>
              {c.programmes.length === 0
                ? <p className="text-sm text-cream-400">Aucun dirigeant n'est encore programmé pour les prochaines séances.</p>
                : c.programmes.map((p) => (
                  <Ligne key={`${p.seance._id}-${p.dirigeant._id}`} u={p.dirigeant} seance={p.seance._id} detail={libelleSeance(p.seance)} />
                ))}
            </section>
            {c.membres && (
              <section>
                <h3 className="eyebrow mb-2">Tous les membres</h3>
                <div className="relative mb-2">
                  <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
                  <input className="input py-2 pl-10" placeholder="Chercher un membre…" value={q} onChange={(e) => setQ(e.target.value)} />
                </div>
                {membres.slice(0, 60).map((u) => (
                  <Ligne key={u._id} u={u} detail={[roleLabel(u), u.choristeId?.pupitre].filter(Boolean).join(' · ')} />
                ))}
              </section>
            )}
            {!c.membres && (
              <p className="hint">Vous pouvez écrire au dirigeant responsable et au dirigeant programmé pour une répétition ou un culte proche. Les dirigeants peuvent ensuite vous répondre.</p>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

/** Fil de discussion avec une personne */
function Fil({ userId, seanceInitiale, onEnvoye }) {
  const { user } = useAuth();
  const moi = user?._id || user?.id;
  const [fil, setFil] = useState(null);
  const [texte, setTexte] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [seance, setSeance] = useState(seanceInitiale || null);
  const dernier = useRef(null);
  const finRef = useRef(null);

  useEffect(() => {
    let actif = true;
    setFil(null);
    conversationService.fil(userId).then(({ data }) => {
      if (!actif) return;
      setFil(data);
      dernier.current = data.messages.at(-1)?.createdAt;
      onEnvoye();
    }).catch((err) => { if (actif) setFil({ erreur: err.response?.data?.message || 'Conversation introuvable' }); });
    const t = setInterval(() => {
      conversationService.fil(userId, dernier.current ? { apres: dernier.current } : {}).then(({ data }) => {
        if (!actif || !data.messages.length) return;
        setFil((f) => ({ ...f, messages: [...f.messages, ...data.messages.filter((x) => !f.messages.some((y) => y._id === x._id))] }));
        dernier.current = data.messages.at(-1).createdAt;
        onEnvoye();
      }).catch(() => {});
    }, 8000);
    return () => { actif = false; clearInterval(t); };
  }, [userId, onEnvoye]);

  useEffect(() => { finRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [fil?.messages?.length]);

  const envoyer = async () => {
    const t = texte.trim();
    if (!t || envoi) return;
    setEnvoi(true);
    try {
      const { data } = await conversationService.envoyer(userId, { texte: t, seance: seance || undefined });
      setFil((f) => ({ ...f, messages: [...f.messages, data] }));
      dernier.current = data.createdAt;
      setTexte('');
      setSeance(null);
      onEnvoye();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Message non envoyé');
    } finally { setEnvoi(false); }
  };

  const supprimer = async (id) => {
    if (!confirm('Supprimer ce message ?')) return;
    try { await conversationService.supprimer(id); setFil((f) => ({ ...f, messages: f.messages.filter((m) => m._id !== id) })); }
    catch (err) { toast.error(err.response?.data?.message || 'Suppression impossible'); }
  };

  if (fil === null) return <div className="flex-1 grid place-items-center"><Loader /></div>;
  if (fil.erreur) return <div className="flex-1 grid place-items-center text-cream-400 p-6">{fil.erreur}</div>;

  let jourPrecedent = null;
  return (
    <>
      <div className="flex items-center gap-3 px-4 sm:px-6 py-3 border-b border-navy-700/60">
        <Link to="/messages" className="icon-btn lg:hidden" aria-label="Retour"><ArrowLeft size={18} /></Link>
        <div className="avatar w-9 h-9 text-sm">{initiale(fil.avec.nom)}</div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-cream-50 truncate">{fil.avec.nom}</p>
          <p className="text-xs text-cream-400 flex items-center gap-1.5"><Lock size={10} /> Conversation privée · {roleLabel(fil.avec)}</p>
        </div>
        {fil.avec.telephone && <a href={`tel:${fil.avec.telephone}`} className="icon-btn" title={`Appeler ${fil.avec.telephone}`}><Phone size={16} /></a>}
      </div>

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-3">
        {fil.messages.length === 0 && (
          <p className="text-center text-sm text-cream-400 py-10">Aucun message encore. Seuls vous et {fil.avec.nom} verrez cette conversation.</p>
        )}
        {fil.messages.map((m) => {
          const j = jourLabel(m.createdAt);
          const separateur = j !== jourPrecedent ? (jourPrecedent = j) : null;
          const estMoi = String(m.de) === String(moi);
          return (
            <div key={m._id}>
              {separateur && (
                <div className="flex items-center gap-3 my-4">
                  <div className="flex-1 h-px bg-navy-700/60" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-navy-400 capitalize">{separateur}</span>
                  <div className="flex-1 h-px bg-navy-700/60" />
                </div>
              )}
              <div className={`group flex items-end gap-2 ${estMoi ? 'justify-end' : ''}`}>
                {estMoi && <button onClick={() => supprimer(m._id)} className="opacity-0 group-hover:opacity-100 icon-btn-danger p-1.5 mb-5" title="Supprimer"><Trash2 size={14} /></button>}
                <div className={`flex flex-col ${estMoi ? 'items-end' : 'items-start'} min-w-0 max-w-[88%] sm:max-w-[80%] lg:max-w-[72%]`}>
                  {m.seance && (
                    <span className="text-[11px] text-gold-300 mb-1 mx-1 flex items-center gap-1"><CalendarDays size={11} /> {libelleSeance(m.seance)}</span>
                  )}
                  <div className={estMoi ? 'bubble-me' : 'bubble-them'}>{m.texte}</div>
                  <span className="text-[10px] text-navy-400 mt-1 mx-1">{heure(m.createdAt)}{estMoi && m.lu && ' · lu'}</span>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={finRef} />
      </div>

      {fil.peutEcrire ? (
        <>
          {seance && (
            <div className="px-4 sm:px-6 pt-3 -mb-1">
              <span className="tag-gold">
                <CalendarDays size={11} /> À propos de la séance programmée
                <button type="button" onClick={() => setSeance(null)} className="ml-1 hover:text-cream-50" aria-label="Retirer"><X size={11} /></button>
              </span>
            </div>
          )}
          <ZoneSaisie valeur={texte} onChange={setTexte} onEnvoyer={envoyer} envoi={envoi} max={4000} placeholder={`Écrire à ${fil.avec.nom}…`} />
        </>
      ) : (
        <p className="border-t border-navy-700/60 p-4 text-sm text-cream-400 text-center">
          Vous pouvez écrire au dirigeant responsable et au dirigeant programmé pour une séance proche. Cette personne n'est pas programmée en ce moment.
        </p>
      )}
    </>
  );
}

export default function Messagerie() {
  const { userId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { rafraichir } = useActivite();
  const [liste, setListe] = useState(null);
  const [nouveau, setNouveau] = useState(false);

  const charger = useCallback(() => {
    conversationService.liste().then(({ data }) => setListe(data)).catch(() => setListe([]));
  }, []);
  const apresEnvoi = useCallback(() => { charger(); rafraichir(); }, [charger, rafraichir]);

  useEffect(() => {
    charger();
    const t = setInterval(charger, 20000);
    return () => clearInterval(t);
  }, [charger]);

  const choisir = (id, seance) => {
    setNouveau(false);
    navigate(`/messages/${id}${seance ? `?seance=${seance}` : ''}`);
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Échanges"
        title="Messages privés"
        subtitle="Écrivez au dirigeant responsable ou au dirigeant programmé pour une répétition ou un culte : seuls vous deux voyez la conversation."
      >
        <button onClick={() => setNouveau(true)} className="btn-primary"><PenSquare size={16} /> Nouveau message</button>
      </PageHeader>

      <div className="card p-0 grid grid-cols-1 lg:grid-cols-[320px_1fr] h-[calc(100vh-260px)] min-h-[480px] overflow-hidden">
        {/* Conversations */}
        <aside className={`border-r border-navy-700/60 overflow-y-auto ${userId ? 'hidden lg:block' : ''}`}>
          {liste === null ? <Loader /> : liste.length === 0 ? (
            <div className="p-8 text-center text-cream-400">
              <Inbox size={28} className="mx-auto text-navy-500 mb-3" />
              <p className="text-sm">Aucune conversation.</p>
              <button onClick={() => setNouveau(true)} className="btn-secondary btn-sm mt-4 mx-auto"><PenSquare size={14} /> Écrire un message</button>
            </div>
          ) : liste.map((c) => (
            <Link key={c.avec._id} to={`/messages/${c.avec._id}`}
              className={`flex items-center gap-3 px-4 py-3 border-b border-navy-800 transition-colors ${userId === c.avec._id ? 'bg-coral-500/10' : 'hover:bg-navy-800/60'}`}>
              <div className="avatar w-10 h-10 text-sm">{initiale(c.avec.nom)}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <p className={`truncate flex-1 ${c.nonLus ? 'font-bold text-cream-50' : 'font-semibold text-cream-100'}`}>{c.avec.nom}</p>
                  <span className="text-[11px] text-navy-400 shrink-0">{quand(c.dernier.createdAt)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <p className={`text-xs truncate flex-1 ${c.nonLus ? 'text-cream-200' : 'text-cream-400'}`}>{c.dernier.deMoi && 'Vous : '}{c.dernier.texte}</p>
                  {c.nonLus > 0 && <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-coral-500 text-navy-950 text-[11px] font-bold grid place-items-center">{c.nonLus}</span>}
                </div>
              </div>
            </Link>
          ))}
        </aside>

        {/* Fil */}
        <section className={`flex-col min-w-0 ${userId ? 'flex' : 'hidden lg:flex'}`}>
          {userId
            ? <Fil key={userId} userId={userId} seanceInitiale={params.get('seance')} onEnvoye={apresEnvoi} />
            : (
              <div className="flex-1 grid place-items-center text-center text-cream-400 p-8">
                <div>
                  <Lock size={28} className="mx-auto text-navy-500 mb-3" />
                  <p className="font-semibold text-cream-200">Choisissez une conversation</p>
                  <p className="text-sm mt-1">ou écrivez un nouveau message.</p>
                </div>
              </div>
            )}
        </section>
      </div>

      {nouveau && <NouveauMessage onChoisir={choisir} onClose={() => setNouveau(false)} />}
    </div>
  );
}
