import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, CornerDownLeft, Plus } from 'lucide-react';
import { navigationPour } from '../navigation';
import { useAuth } from '../context/AuthContext';
import { peut } from '../utils/roles';
import { Calque } from './Modal';

const normaliser = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Recherche rapide (Ctrl + K) : aller à une page ou lancer une action */
export default function CommandPalette({ open, onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef(null);

  const commandes = useMemo(() => {
    const pages = navigationPour(user).flatMap((s) => s.items.map((i) => ({
      id: i.to, label: i.label, aide: i.description, icon: i.icon, groupe: 'Aller à', to: i.to
    })));
    const actions = [
      peut(user, 'presences.pointer') && { id: 'a-pointage', label: 'Nouvelle liste de présence', aide: 'Répétition ou culte', icon: Plus, groupe: 'Actions', to: '/presences/nouveau' },
      peut(user, 'devoirs.donner') && { id: 'a-devoir', label: 'Donner un devoir', aide: 'À un groupe ou à un choriste', icon: Plus, groupe: 'Actions', to: '/devoirs?nouveau=1' },
      peut(user, 'demandes.creer') && { id: 'a-demande', label: 'Demander des partitions', aide: 'Transmettre une liste de cantiques', icon: Plus, groupe: 'Actions', to: '/partitions?nouveau=1' },
      peut(user, 'repertoire.gerer') && { id: 'a-chant', label: 'Ajouter un cantique', aide: 'Au répertoire', icon: Plus, groupe: 'Actions', to: '/chants/nouveau' }
    ].filter(Boolean);
    return [...actions, ...pages];
  }, [user]);

  const resultats = useMemo(() => {
    const n = normaliser(q.trim());
    if (!n) return commandes;
    return commandes.filter((c) => normaliser(`${c.label} ${c.aide || ''}`).includes(n));
  }, [q, commandes]);

  useEffect(() => {
    if (open) { setQ(''); setIndex(0); setTimeout(() => inputRef.current?.focus(), 10); }
  }, [open]);
  useEffect(() => setIndex(0), [q]);

  if (!open) return null;

  const aller = (c) => { onClose(); navigate(c.to); };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(i + 1, resultats.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)); }
    if (e.key === 'Enter' && resultats[index]) aller(resultats[index]);
    if (e.key === 'Escape') onClose();
  };

  let groupeCourant = null;

  return (
    <Calque>
    <div className="fixed inset-0 z-[60] flex items-start justify-center pt-[12vh] px-4 bg-navy-950/75 backdrop-blur-sm animate-fade" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-xl rounded-2xl bg-navy-850 border border-navy-700 shadow-2xl overflow-hidden animate-pop" role="dialog" aria-label="Recherche rapide">
        <div className="flex items-center gap-3 px-5 border-b border-navy-700/70">
          <Search size={18} className="text-navy-400" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Rechercher une page ou une action…"
            className="flex-1 bg-transparent py-4 text-cream-50 placeholder:text-navy-400 focus:outline-none"
          />
          <span className="kbd">Échap</span>
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-2">
          {resultats.length === 0 && <p className="px-4 py-8 text-center text-sm text-cream-400">Aucun résultat pour « {q} »</p>}
          {resultats.map((c, i) => {
            const titre = c.groupe !== groupeCourant ? (groupeCourant = c.groupe) : null;
            return (
              <div key={c.id}>
                {titre && <p className="px-3 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-navy-400">{titre}</p>}
                <button
                  onMouseEnter={() => setIndex(i)}
                  onClick={() => aller(c)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${i === index ? 'bg-coral-500/10' : ''}`}
                >
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${i === index ? 'bg-coral-500/20 text-coral-300' : 'bg-navy-800 text-cream-300'}`}>
                    <c.icon size={16} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold text-cream-50">{c.label}</span>
                    {c.aide && <span className="block text-xs text-cream-400 truncate">{c.aide}</span>}
                  </span>
                  {i === index && <CornerDownLeft size={14} className="text-coral-300" />}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
    </Calque>
  );
}
