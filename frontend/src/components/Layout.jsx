import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X, Search, Bell, ChevronRight, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useActivite } from '../context/ActiviteContext';
import Logo from './Logo';
import CommandPalette from './CommandPalette';
import { navigationPour, entreePour } from '../navigation';
import Loader from './Loader';
import { initiale } from '../theme';
import { roleLabel, peut } from '../utils/roles';

function Badge({ n, ton = 'coral' }) {
  if (!n) return null;
  const cls = ton === 'rose' ? 'bg-rose-500 text-cream-50' : 'bg-coral-500 text-navy-950';
  return <span className={`ml-auto min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center ${cls}`}>{n > 99 ? '99+' : n}</span>;
}

/** Éléments « à traiter » affichés dans la cloche et sur le tableau de bord */
export function aTraiter(a, user) {
  if (!a) return [];
  const l = [];
  const s = (n, un, plusieurs) => (n > 1 ? plusieurs : un);
  if (a.reponsesAttendues) l.push({ to: '/planning', texte: `${a.reponsesAttendues} séance${s(a.reponsesAttendues, '', 's')} vous ${s(a.reponsesAttendues, 'a été confiée', 'ont été confiées')} : indiquez si vous êtes disponible`, ton: 'rose' });
  if (peut(user, 'planning.organiser') || peut(user, 'planning.instru')) {
    if (a.remplacements) l.push({ to: '/planning', texte: `${a.remplacements} séance${s(a.remplacements, '', 's')} : remplaçant à désigner${a.volontairesProposes ? ` (${a.volontairesProposes} avec un dirigeant disponible)` : ''}`, ton: 'rose' });
    if (a.seancesAAffecter) l.push({ to: '/planning', texte: `${a.seancesAAffecter} séance${s(a.seancesAAffecter, '', 's')} à affecter dans les deux prochaines semaines` });
    if (a.sansReponse) l.push({ to: '/equipe', texte: `${a.sansReponse} affectation${s(a.sansReponse, '', 's')} sans réponse du dirigeant` });
  } else if (peut(user, 'planning.repondre') && a.remplacements) {
    l.push({ to: '/planning', texte: `${a.remplacements} séance${s(a.remplacements, ' attend', 's attendent')} un remplaçant : signalez-vous si vous êtes libre` });
  }
  if (a.aCorriger) l.push({ to: '/devoirs', texte: `${a.aCorriger} audio${s(a.aCorriger, '', 's')} de devoir à corriger` });
  if (a.messagesPrivesNonLus) l.push({ to: '/messages', texte: `${a.messagesPrivesNonLus} message${s(a.messagesPrivesNonLus, '', 's')} privé${s(a.messagesPrivesNonLus, '', 's')} non lu${s(a.messagesPrivesNonLus, '', 's')}`, ton: 'rose' });
  if (a.comptesRendusAPublier) l.push({ to: '/cantiques-chantes', texte: `${a.comptesRendusAPublier} séance${s(a.comptesRendusAPublier, '', 's')} sans liste de cantiques (chantés ou joués) à publier` });
  if (a.nouveauxMessages) l.push({ to: '/salon', texte: `${a.nouveauxMessages} nouveau${s(a.nouveauxMessages, '', 'x')} message${s(a.nouveauxMessages, '', 's')} au salon` });
  if (a.demandesPretes) l.push({ to: '/partitions', texte: `${a.demandesPretes} demande${s(a.demandesPretes, '', 's')} de partitions prête${s(a.demandesPretes, '', 's')}` });
  if (a.demandesEnAttente) l.push({ to: '/partitions', texte: `${a.demandesEnAttente} demande${s(a.demandesEnAttente, '', 's')} de partitions à préparer`, ton: 'rose' });
  if (a.pointagesConfies) l.push({ to: '/planning', texte: `Vous faites la liste de présence de ${a.pointagesConfies} séance${s(a.pointagesConfies, '', 's')} cette semaine` });
  if (a.devoirsARendre) l.push({ to: '/devoirs', texte: `${a.devoirsARendre} devoir${s(a.devoirsARendre, '', 's')} à rendre` });
  return l;
}

function useClickOutside(ref, onOut) {
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && onOut();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, onOut]);
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { activite, rafraichir } = useActivite();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  const [cloche, setCloche] = useState(false);
  const [menuUser, setMenuUser] = useState(false);
  const clocheRef = useRef(null);
  const userRef = useRef(null);
  useClickOutside(clocheRef, () => setCloche(false));
  useClickOutside(userRef, () => setMenuUser(false));

  const sections = navigationPour(user);
  const courant = entreePour(location.pathname);
  const taches = aTraiter(activite, user);

  // Raccourci Ctrl/Cmd + K
  useEffect(() => {
    const h = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  // À chaque changement de page : haut de page, fermeture des menus, compteurs à jour
  useEffect(() => {
    window.scrollTo({ top: 0 });
    setOpen(false); setCloche(false); setMenuUser(false);
    rafraichir();
  }, [location.pathname, rafraichir]);

  useEffect(() => {
    document.title = courant ? `${courant.item.label} · Chorus` : 'Chorus · Gestion de chorale';
  }, [courant]);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="min-h-screen flex">
      {/* Barre latérale */}
      <aside className={`
        fixed lg:sticky lg:top-0 inset-y-0 left-0 z-40 w-72 h-screen
        bg-navy-900 border-r border-navy-700/60
        transform ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0
        transition-transform duration-300 ease-out flex flex-col
      `}>
        <div className="h-16 px-6 flex items-center justify-between border-b border-navy-700/60">
          <Link to="/"><Logo /></Link>
          <button onClick={() => setOpen(false)} className="icon-btn lg:hidden" aria-label="Fermer le menu"><X size={18} /></button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          {sections.map((s) => (
            <div key={s.titre}>
              <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-navy-400">{s.titre}</p>
              <div className="space-y-0.5">
                {s.items.map(({ to, label, icon: Icon, badge, badgeTon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-3 px-3 py-2 rounded-lg text-[13.5px] font-medium transition-colors ${
                        isActive ? 'bg-navy-800 text-cream-50' : 'text-cream-300 hover:bg-navy-850 hover:text-cream-50'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className={`absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-coral-500 transition-all duration-300 ${isActive ? 'opacity-100' : 'opacity-0 scale-y-0'}`} />
                        <Icon size={17} className={isActive ? 'text-coral-400' : 'text-navy-400 group-hover:text-cream-200'} />
                        <span className="truncate">{label}</span>
                        <Badge n={badge?.(activite)} ton={badgeTon} />
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-navy-700/60 text-[11px] text-navy-400 leading-relaxed">
          Répétitions : mardi 15h30, samedi 15h00, dimanche 13h.<br />
          Cultes : mercredi et jeudi 15h45, dimanche 08h20.
        </div>
      </aside>

      {open && <div className="fixed inset-0 bg-navy-950/70 backdrop-blur-sm z-30 lg:hidden animate-fade" onClick={() => setOpen(false)} />}

      {/* Contenu */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-navy-950/80 backdrop-blur-md border-b border-navy-700/60">
          <div className="h-full max-w-7xl mx-auto px-4 sm:px-8 flex items-center gap-3">
            <button onClick={() => setOpen(true)} className="icon-btn lg:hidden -ml-2" aria-label="Ouvrir le menu"><Menu size={20} /></button>

            {/* Fil d'Ariane */}
            <nav className="hidden sm:flex items-center gap-1.5 text-sm min-w-0" aria-label="Fil d'Ariane">
              <span className="text-navy-400">{courant?.section || 'Chorus'}</span>
              {courant && courant.item.to !== '/' && (
                <>
                  <ChevronRight size={14} className="text-navy-500" />
                  <Link to={courant.item.to} className="text-cream-200 hover:text-cream-50 truncate">{courant.item.label}</Link>
                </>
              )}
            </nav>
            <div className="sm:hidden"><Logo compact /></div>

            <div className="flex-1" />

            <button onClick={() => setPalette(true)} className="hidden md:flex items-center gap-3 w-64 px-3 py-2 rounded-lg bg-navy-850 border border-navy-700/70 text-sm text-navy-400 hover:border-navy-500 hover:text-cream-300 transition-colors">
              <Search size={15} /> Rechercher…
              <span className="ml-auto kbd">Ctrl K</span>
            </button>
            <button onClick={() => setPalette(true)} className="icon-btn md:hidden" aria-label="Rechercher"><Search size={19} /></button>

            {/* Cloche */}
            <div className="relative" ref={clocheRef}>
              <button onClick={() => setCloche((c) => !c)} className="icon-btn relative" aria-label="À traiter">
                <Bell size={19} />
                {taches.length > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-coral-500 ring-2 ring-navy-950" />}
              </button>
              {cloche && (
                <div className="dropdown right-0 w-80">
                  <p className="px-4 pt-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-cream-400">À traiter</p>
                  {taches.length === 0 ? (
                    <p className="px-4 pb-4 text-sm text-cream-400">Tout est à jour. Rien ne vous attend pour le moment.</p>
                  ) : (
                    <div className="pb-2">
                      {taches.map((t) => (
                        <Link key={t.texte} to={t.to} className="flex items-start gap-3 px-4 py-2.5 hover:bg-navy-800 transition-colors">
                          <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${t.ton === 'rose' ? 'bg-rose-400' : 'bg-coral-500'}`} />
                          <span className="text-sm text-cream-100">{t.texte}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Utilisateur */}
            <div className="relative" ref={userRef}>
              <button onClick={() => setMenuUser((m) => !m)} className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-lg hover:bg-navy-850 transition-colors">
                <div className="avatar w-8 h-8 text-sm">{initiale(user?.nom)}</div>
                <div className="hidden lg:block text-left leading-tight">
                  <p className="text-sm font-semibold text-cream-50 max-w-[140px] truncate">{user?.nom}</p>
                  <p className="text-[11px] text-cream-400">{roleLabel(user)}</p>
                </div>
                <ChevronDown size={14} className="hidden lg:block text-navy-400" />
              </button>
              {menuUser && (
                <div className="dropdown right-0 w-64">
                  <div className="px-4 py-3 border-b border-navy-700/70">
                    <p className="text-sm font-semibold text-cream-50 truncate">{user?.nom}</p>
                    <p className="text-xs text-cream-400 truncate">{user?.email}</p>
                    <span className="tag-coral mt-2">{roleLabel(user)}</span>
                  </div>
                  <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-4 py-3 text-sm text-cream-200 hover:bg-navy-800 hover:text-cream-50 transition-colors">
                    <LogOut size={16} /> Se déconnecter
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-8 sm:px-8 sm:py-10">
          <div key={location.pathname} className="max-w-7xl mx-auto animate-page">
            <Suspense fallback={<Loader />}><Outlet /></Suspense>
          </div>
        </main>
      </div>

      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </div>
  );
}
