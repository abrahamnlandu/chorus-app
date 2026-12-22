import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Music2, Trash2, Lock } from 'lucide-react';
import { ZoneSaisie, jourLabel, heure } from '../components/Discussion';
import toast from 'react-hot-toast';
import { choraleService } from '../services/choraleService';
import { useAuth } from '../context/AuthContext';
import { useActivite } from '../context/ActiviteContext';
import { PageHeader } from '../components/ui';
import { initiale } from '../theme';
import { roleLabel, peut, estDirigeant, choralesDeUser } from '../utils/roles';

/** Trois discussions : générale, chorale voix, chorale instrumentale (selon les chorales du membre) */
const CANAUX = [
  { cle: 'general', label: 'Générale', chorale: null, sousTitre: 'Les deux chorales ensemble : annonces, encouragements, questions.', placeholder: 'Écrire aux deux chorales…' },
  { cle: 'voix', label: 'Chorale voix', chorale: 'Voix', sousTitre: 'Entre chanteurs : répétitions, voix, cantiques chantés.', placeholder: 'Écrire à la chorale voix…' },
  { cle: 'instrumentale', label: 'Chorale instrumentale', chorale: 'Instrumentale', sousTitre: 'Entre instrumentistes : répétitions, morceaux, cantiques joués.', placeholder: 'Écrire à la chorale instrumentale…' }
];

export default function ChatChorale() {
  const { user } = useAuth();
  const { marquerChoraleVue } = useActivite();
  const moi = user?._id || user?.id;
  const moderateur = peut(user, 'chorale.moderer');
  const canaux = CANAUX.filter((c) => !c.chorale || choralesDeUser(user).includes(c.chorale));
  const [canal, setCanal] = useState('general');
  const courant = canaux.find((c) => c.cle === canal) || canaux[0];
  const [messages, setMessages] = useState(null);
  const [texte, setTexte] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const finRef = useRef(null);
  const dernier = useRef(null);

  // Chargement puis nouveaux messages toutes les 10 secondes
  useEffect(() => {
    let actif = true;
    setMessages(null);
    dernier.current = null;
    choraleService.getAll(canal).then(({ data }) => {
      if (!actif) return;
      setMessages(data);
      dernier.current = data.at(-1)?.createdAt;
      marquerChoraleVue();
    }).catch(() => setMessages([]));
    const t = setInterval(() => {
      choraleService.getAll(canal, dernier.current ? { apres: dernier.current } : {}).then(({ data }) => {
        if (!actif || !data.length) return;
        setMessages((m) => [...(m || []), ...data.filter((x) => !(m || []).some((y) => y._id === x._id))]);
        dernier.current = data.at(-1).createdAt;
        marquerChoraleVue();
      }).catch(() => {});
    }, 10000);
    return () => { actif = false; clearInterval(t); };
  }, [marquerChoraleVue, canal]);

  useEffect(() => { finRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages?.length]);

  const envoyer = async () => {
    const t = texte.trim();
    if (!t || envoi) return;
    setEnvoi(true);
    try {
      const { data } = await choraleService.create(canal, { texte: t });
      setMessages((m) => [...(m || []), data]);
      dernier.current = data.createdAt;
      setTexte('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Message non envoyé');
    } finally { setEnvoi(false); }
  };

  const supprimer = async (m) => {
    const sienne = m.auteur?._id === moi;
    if (!confirm(sienne ? 'Supprimer votre message ?' : `Retirer le message de ${m.auteur?.nom} ?`)) return;
    try { await choraleService.remove(canal, m._id); setMessages((l) => l.filter((x) => x._id !== m._id)); }
    catch (err) { toast.error(err.response?.data?.message || 'Suppression impossible'); }
  };

  let jourPrecedent = null;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Échanges"
        title="Discussions"
        subtitle={`${courant.sousTitre} Restons bienveillants.`}
      >
        <Link to="/messages" className="btn-secondary"><Lock size={16} /> Écrire en privé à un dirigeant</Link>
      </PageHeader>

      {canaux.length > 1 && (
        <div className="segmented">
          {canaux.map((c) => (
            <button key={c.cle} onClick={() => setCanal(c.cle)} className={`segment ${canal === c.cle ? 'segment-active' : ''}`}>{c.label}</button>
          ))}
        </div>
      )}

      <div className="card p-0 flex flex-col h-[calc(100vh-300px)] min-h-[480px]">
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-3">
          {messages !== null && messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center text-cream-400">
              <MessageCircle size={28} className="text-navy-500 mb-3" />
              <p className="font-semibold text-cream-200">Aucun message pour l'instant</p>
              <p className="text-sm mt-1 max-w-sm">Lancez la conversation : un mot d'accueil, une question sur la prochaine répétition…</p>
            </div>
          )}
          {(messages || []).map((m) => {
            const j = jourLabel(m.createdAt);
            const separateur = j !== jourPrecedent ? (jourPrecedent = j) : null;
            const estMoi = m.auteur?._id === moi;
            const peutSupprimer = estMoi || moderateur;
            return (
              <div key={m._id}>
                {separateur && (
                  <div className="flex items-center gap-3 my-4">
                    <div className="flex-1 h-px bg-navy-700/60" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-navy-400 capitalize">{separateur}</span>
                    <div className="flex-1 h-px bg-navy-700/60" />
                  </div>
                )}
                {m.systeme ? (
                  <div className="group flex justify-center">
                    <div className="flex items-start gap-3 max-w-[92%] sm:max-w-[80%] px-4 py-3 rounded-xl bg-gold-400/10 border border-gold-400/25 text-sm text-cream-100">
                      <Music2 size={16} className="text-gold-300 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="whitespace-pre-line break-words">{m.texte}</p>
                        <p className="text-[10px] text-cream-400 mt-1.5">
                          Publié par {m.auteur?.nom} · {heure(m.createdAt)} · <Link to="/cantiques-chantes" className="hover:text-coral-300 underline">{canal === 'instrumentale' ? 'voir les cantiques joués' : 'voir les cantiques'}</Link>
                        </p>
                      </div>
                      {moderateur && <button onClick={() => supprimer(m)} className="opacity-0 group-hover:opacity-100 icon-btn-danger p-1" title="Retirer"><Trash2 size={13} /></button>}
                    </div>
                  </div>
                ) : (
                  <div className={`group flex items-end gap-2 ${estMoi ? 'justify-end' : ''}`}>
                    {!estMoi && <div className="avatar w-8 h-8 text-xs">{initiale(m.auteur?.nom)}</div>}
                    {estMoi && peutSupprimer && (
                      <button onClick={() => supprimer(m)} className="opacity-0 group-hover:opacity-100 icon-btn-danger p-1.5 mb-5" title="Supprimer"><Trash2 size={14} /></button>
                    )}
                    <div className={`flex flex-col ${estMoi ? 'items-end' : 'items-start'} min-w-0 max-w-[88%] sm:max-w-[80%] lg:max-w-[72%]`}>
                      {!estMoi && (
                        <span className="text-xs text-cream-400 mb-1 ml-1">
                          {m.auteur?.nom}
                          {(estDirigeant(m.auteur) || m.auteur?.role === 'partitions') && <span className="ml-1.5 text-coral-300">· {roleLabel(m.auteur)}</span>}
                        </span>
                      )}
                      <div className={estMoi ? 'bubble-me' : 'bubble-them'}>{m.texte}</div>
                      <span className="text-[10px] text-navy-400 mt-1 mx-1">{heure(m.createdAt)}</span>
                    </div>
                    {!estMoi && moderateur && (
                      <button onClick={() => supprimer(m)} className="opacity-0 group-hover:opacity-100 icon-btn-danger p-1.5 mb-5" title="Retirer ce message"><Trash2 size={14} /></button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          <div ref={finRef} />
        </div>
        <ZoneSaisie valeur={texte} onChange={setTexte} onEnvoyer={envoyer} envoi={envoi} placeholder={courant.placeholder} />
      </div>
    </div>
  );
}
