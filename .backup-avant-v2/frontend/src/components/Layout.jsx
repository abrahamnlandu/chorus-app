import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Home, Users, ClipboardCheck, Music, Calendar, BarChart3, LogOut, Menu, X,
  Bell, Wallet, FileText, Headphones
} from 'lucide-react';
import { useState } from 'react';
import Logo from './Logo';
import { initiale } from '../theme';

const sections = [
  {
    titre: 'Principal',
    items: [
      { to: '/', label: 'Tableau de bord', icon: Home },
      { to: '/choristes', label: 'Choristes', icon: Users },
      { to: '/presences', label: 'Présences', icon: ClipboardCheck }
    ]
  },
  {
    titre: 'Musique & cultes',
    items: [
      { to: '/chants', label: 'Répertoire', icon: Music },
      { to: '/audio', label: 'Audio', icon: Headphones },
      { to: '/programmes', label: 'Programmes', icon: FileText },
      { to: '/evenements', label: 'Événements', icon: Calendar }
    ]
  },
  {
    titre: 'Administration',
    items: [
      { to: '/cotisations', label: 'Cotisations', icon: Wallet },
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/statistiques', label: 'Statistiques', icon: BarChart3 }
    ]
  }
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex">
      {/* Barre latérale */}
      <aside className={`
        fixed lg:sticky lg:top-0 inset-y-0 left-0 z-30 w-72 h-screen
        bg-navy-900/95 backdrop-blur border-r border-navy-700/60
        transform ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0
        transition-transform duration-300 flex flex-col
      `}>
        <div className="px-6 py-6 flex items-center justify-between">
          <Logo />
          <button onClick={() => setOpen(false)} className="icon-btn lg:hidden" aria-label="Fermer le menu">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 pb-4 space-y-6">
          {sections.map((s) => (
            <div key={s.titre}>
              <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-navy-400">{s.titre}</p>
              <div className="space-y-1">
                {s.items.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-coral-500/10 text-coral-300'
                          : 'text-cream-300 hover:bg-navy-800 hover:text-cream-50'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className={`absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-coral-500 transition-opacity ${isActive ? 'opacity-100' : 'opacity-0'}`} />
                        <Icon size={18} className={isActive ? 'text-coral-400' : 'text-navy-400 group-hover:text-cream-200'} />
                        {label}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-navy-700/60">
          <div className="flex items-center gap-3 p-2 rounded-xl bg-navy-850">
            <div className="avatar w-10 h-10 text-base">{initiale(user?.nom)}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-cream-50 truncate">{user?.nom}</p>
              <p className="text-xs text-cream-400 capitalize">{user?.role}</p>
            </div>
            <button onClick={handleLogout} className="icon-btn" title="Déconnexion" aria-label="Déconnexion">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {open && <div className="fixed inset-0 bg-navy-950/70 backdrop-blur-sm z-20 lg:hidden" onClick={() => setOpen(false)} />}

      {/* Contenu */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-10 bg-navy-900/90 backdrop-blur border-b border-navy-700/60 px-4 py-3 flex items-center justify-between">
          <button onClick={() => setOpen(true)} className="icon-btn" aria-label="Ouvrir le menu">
            <Menu size={20} />
          </button>
          <Logo compact />
          <div className="w-9" />
        </header>
        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-10">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
