import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Home, Users, ClipboardCheck, Music, Calendar, BarChart3, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Bell, DollarSign, FileText, Headphones } from 'lucide-react';
const nav = [
  { to: '/', label: 'Tableau de bord', icon: Home },
  { to: '/choristes', label: 'Choristes', icon: Users },
  { to: '/presences', label: 'Présences', icon: ClipboardCheck },
  { to: '/chants', label: 'Répertoire', icon: Music },
  { to: '/audio', label: 'Audio', icon: Headphones },
  { to: '/programmes', label: 'Programmes', icon: FileText },
  { to: '/evenements', label: 'Événements', icon: Calendar },
  { to: '/cotisations', label: 'Cotisations', icon: DollarSign },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/statistiques', label: 'Statistiques', icon: BarChart3 }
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
    <div className="min-h-screen flex bg-gray-50">
      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 
        transform ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0
        transition-transform duration-200 flex flex-col
      `}>
        <div className="p-6 flex items-center gap-3 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-xl">
            🎵
          </div>
          <div>
            <h1 className="font-bold text-lg text-gray-900">Chorus App</h1>
            <p className="text-xs text-gray-500">Gestion de chorale</p>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-50'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold">
              {user?.nom?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{user?.nom}</p>
              <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="btn-secondary w-full justify-center text-sm">
            <LogOut size={16} /> Déconnexion
          </button>
        </div>
      </aside>

      {open && <div className="fixed inset-0 bg-black/30 z-20 lg:hidden" onClick={() => setOpen(false)} />}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden bg-white border-b border-gray-200 p-4 flex items-center justify-between">
          <button onClick={() => setOpen(!open)} className="p-2">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
          <span className="font-bold">Chorus App</span>
          <div className="w-8" />
        </header>
        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}