import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../components/Logo';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Connexion réussie 🎵');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Panneau décoratif */}
      <div className="relative hidden lg:flex flex-col justify-between p-12 overflow-hidden bg-navy-900 border-r border-navy-700/60">
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-coral-500/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-24 w-[28rem] h-[28rem] rounded-full bg-navy-500/30 blur-3xl" />
        {/* Portée musicale stylisée */}
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 space-y-5 opacity-[0.07]">
          {[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-px bg-cream-100" />)}
        </div>

        <div className="relative"><Logo /></div>

        <div className="relative max-w-md">
          <p className="eyebrow mb-4">Chorale · RD Congo</p>
          <h2 className="font-display text-5xl font-semibold leading-[1.1] text-cream-50">
            Une seule voix,<br />
            <span className="text-coral-400 italic">mille cœurs</span>.
          </h2>
          <p className="mt-6 text-cream-300 leading-relaxed">
            Planning des répétitions et des cultes, présences, cantiques et partitions,
            devoirs audio et coordination des dirigeants : toute la vie de la chorale au même endroit.
          </p>
        </div>

        <p className="relative text-xs text-navy-400">« Chantez à l'Éternel un cantique nouveau. » — Psaume 96:1</p>
      </div>

      {/* Formulaire */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-10 flex justify-center"><Logo /></div>

          <h1 className="font-display text-3xl font-semibold text-cream-50">Bon retour parmi nous</h1>
          <p className="mt-2 text-cream-400">Connectez-vous pour gérer votre chorale.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label className="label">Email</label>
              <div className="relative">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-navy-400" />
                <input
                  type="email"
                  className="input pl-11"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  placeholder="admin@chorus.app"
                />
              </div>
            </div>
            <div>
              <label className="label">Mot de passe</label>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-navy-400" />
                <input
                  type="password"
                  className="input pl-11"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                  placeholder="••••••••"
                />
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3 text-base">
              {loading ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
