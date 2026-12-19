import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { setLoading(false); return; }
    api.get('/auth/me')
      .then(({ data }) => setUser(data))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  // Au retour sur l'onglet, on relit le profil : un changement de rôle ou de délégation
  // fait par l'administrateur s'applique sans avoir à se reconnecter.
  useEffect(() => {
    let dernier = Date.now();
    const rafraichir = () => {
      if (!localStorage.getItem('token') || Date.now() - dernier < 60000) return;
      dernier = Date.now();
      api.get('/auth/me')
        .then(({ data }) => setUser(data))
        .catch((err) => {
          if (err.response?.status === 401) { localStorage.removeItem('token'); setUser(null); }
        });
    };
    window.addEventListener('focus', rafraichir);
    return () => window.removeEventListener('focus', rafraichir);
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);