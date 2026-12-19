import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Info, Hand, CalendarRange, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { messageService } from '../services/messageService';
import { planningService } from '../services/planningService';
import { useAuth } from '../context/AuthContext';
import { useActivite } from '../context/ActiviteContext';
import { PageHeader } from '../components/ui';
import { initiale, isoJour, formatDate, statutTag } from '../theme';
import { roleLabel } from '../utils/roles';

const jourLabel = (d) => {
  const x = new Date(d);
  const auj = new Date();
  const hier = new Date(); hier.setDate(auj.getDate() - 1);
  if (x.toDateString() === auj.toDateString()) return 'Aujourd\'hui';
  if (x.toDateString() === hier.toDateString()) return 'Hier';
  return x.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
};

export default function SalonDirigeants() {
  const { user } = useAuth();
  const { marquerMessagesVus, rafraichir } = useActivite();
  const moi = user?._id || user?.id;
  const [messages, setMessages] = useState([]);
  const [texte, setTexte] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [aPourvoir, setAPourvoir] = useState([]);
  const finRef = useRef(null);
  const dernier = useRef(null);

  const chargerSeances = useCallback(() => {
    const fin = new Date(); fin.setDate(fin.getDate() + 21);
    planningService.getAll({ debut: isoJour(), fin: isoJour(fin) })
      .then(({ data }) => setAPourvoir(data.filter((s) => !s.dirigeant && s.statut !== 'Annulée')))
      .catch(() => {});
  }, []);

  // Chargement initial puis nouveaux messages toutes les 10 secondes
  useEffect(() => {
    messageService.getAll().then(({ data }) => {
      setMessages(data);
      dernier.current = data.at(-1)?.createdAt;
      marquerMessagesVus();
    });
    chargerSeances();
    const t = setInterval(() => {
      messageService.getAll(dernier.current ? { apres: dernier.current } : {}).then(({ data }) => {
        if (data.length) {
          setMessages((m) => [...m, ...data.filter((x) => !m.some((y) => y._id === x._id))]);
          dernier.current = data.at(-1).createdAt;
          marquerMessagesVus();
          if (data.some((x) => x.systeme)) chargerSeances();
        }
      }).catch(() => {});
    }, 10000);
    return () => clearInterval(t);
  }, [marquerMessagesVus, chargerSeances]);

  useEffect(() => { finRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages.length]);

  const envoyer = async (e) => {
    e?.preventDefault();
    const t = texte.trim();
    if (!t) return;
    setEnvoi(true);
    try {
      const { data } = await messageService.create({ texte: t });
      setMessages((m) => [...m, data]);
      dernier.current = data.createdAt;
      setTexte('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Message non envoyé');
    } finally { setEnvoi(false); }
  };

  const supprimer = async (id) => {
    if (!confirm('Supprimer ce message ?')) return;
    try { await messageService.remove(id); setMessages((m) => m.filter((x) => x._id !== id)); }
    catch (err) { toast.error(err.response?.data?.message || 'Suppression impossible'); }
  };

  const prendre = async (s) => {
    try {
      await planningService.prendre(s._id);
      toast.success('Merci ! La séance vous est confiée');
      chargerSeances(); rafraichir();
      const { data } = await messageService.getAll(dernier.current ? { apres: dernier.current } : {});
      if (data.length) { setMessages((m) => [...m, ...data]); dernier.current = data.at(-1).createdAt; }
    } catch (err) { toast.error(err.response?.data?.message || 'Action impossible'); }
  };

  let jourPrecedent = null;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Coordination"
        title="Salon des dirigeants"
        subtitle="Un espace réservé aux dirigeants pour se coordonner : disponibilités, remplacements, choix des cantiques."
      />

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6 items-start">
        {/* Fil de discussion */}
        <div className="card p-0 flex flex-col h-[calc(100vh-260px)] min-h-[480px]">
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-3">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center text-cream-400">
                <Info size={28} className="text-navy-500 mb-3" />
                <p className="font-semibold text-cream-200">Aucun message pour l'instant</p>
                <p className="text-sm mt-1 max-w-sm">Écrivez le premier message : par exemple, indiquez vos disponibilités de la semaine.</p>
              </div>
            )}
            {messages.map((m) => {
              const j = jourLabel(m.createdAt);
              const separateur = j !== jourPrecedent ? (jourPrecedent = j) : null;
              const estMoi = m.auteur?._id === moi;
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
                    <div className="flex justify-center">
                      <div className="flex items-start gap-2 max-w-[90%] px-4 py-2.5 rounded-xl bg-gold-400/10 border border-gold-400/25 text-sm text-cream-100">
                        <CalendarRange size={15} className="text-gold-300 shrink-0 mt-0.5" />
                        <span>{m.texte}</span>
                      </div>
                    </div>
                  ) : (
                    <div className={`group flex items-end gap-2 ${estMoi ? 'justify-end' : ''}`}>
                      {!estMoi && <div className="avatar w-8 h-8 text-xs">{initiale(m.auteur?.nom)}</div>}
                      <div className={`flex flex-col ${estMoi ? 'items-end' : 'items-start'} max-w-full`}>
                        {!estMoi && <span className="text-xs text-cream-400 mb-1 ml-1">{m.auteur?.nom}</span>}
                        <div className={estMoi ? 'bubble-me' : 'bubble-them'}>{m.texte}</div>
                        <span className="text-[10px] text-navy-400 mt-1 mx-1">
                          {new Date(m.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      {estMoi && (
                        <button onClick={() => supprimer(m._id)} className="opacity-0 group-hover:opacity-100 icon-btn-danger p-1.5 mb-5" title="Supprimer"><Trash2 size={14} /></button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={finRef} />
          </div>

          <form onSubmit={envoyer} className="border-t border-navy-700/60 p-3 sm:p-4 flex items-end gap-2">
            <textarea
              rows={1}
              value={texte}
              onChange={(e) => setTexte(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); envoyer(); } }}
              placeholder="Écrire aux dirigeants…  (Entrée pour envoyer, Maj + Entrée pour aller à la ligne)"
              className="input resize-none max-h-40"
            />
            <button type="submit" disabled={envoi || !texte.trim()} className="btn-primary h-[46px]" aria-label="Envoyer"><Send size={16} /></button>
          </form>
        </div>

        {/* Séances sans dirigeant */}
        <div className="space-y-6">
          <div className="card">
            <h2 className="section-title mb-1">Séances à pourvoir</h2>
            <p className="text-xs text-cream-400 mb-4">Trois prochaines semaines</p>
            {aPourvoir.length === 0 ? (
              <p className="text-sm text-cream-400">Toutes les séances ont un dirigeant.</p>
            ) : (
              <ul className="space-y-3">
                {aPourvoir.map((s) => (
                  <li key={s._id} className="surface p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-cream-50 truncate">{s.titre || s.type}</p>
                        <p className="text-xs text-cream-400 capitalize">{formatDate(s.date)}{s.heure && ` · ${s.heure}`}</p>
                      </div>
                      <span className={statutTag[s.statut]}>{s.statut === 'Remplaçant recherché' ? 'Relais' : 'Libre'}</span>
                    </div>
                    <button onClick={() => prendre(s)} className="btn-primary btn-sm w-full justify-center mt-3"><Hand size={14} /> Je suis disponible</button>
                  </li>
                ))}
              </ul>
            )}
            <Link to="/planning" className="btn-ghost btn-sm w-full justify-center mt-4">Voir tout le planning</Link>
          </div>
          <div className="card">
            <p className="text-xs text-cream-400 leading-relaxed">
              Connecté en tant que <strong className="text-cream-100">{user?.nom}</strong> ({roleLabel(user)}).
              Les messages sont visibles par tous les dirigeants et l'administrateur.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
