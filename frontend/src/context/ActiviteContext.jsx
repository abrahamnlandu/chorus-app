import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { activiteService } from '../services/activiteService';
import { useAuth } from './AuthContext';

const ActiviteContext = createContext({ activite: null, rafraichir: () => {}, marquerMessagesVus: () => {}, marquerChoraleVue: () => {} });
const CLE_MESSAGES = 'chorus.messagesVus';
const CLE_CHORALE = 'chorus.choraleVue';
const lire = (cle) => { try { return localStorage.getItem(cle) || undefined; } catch { return undefined; } };

/** Compteurs « à traiter » de l'utilisateur, rafraîchis toutes les minutes */
export function ActiviteProvider({ children }) {
  const { user } = useAuth();
  const [activite, setActivite] = useState(null);

  const rafraichir = useCallback(() => {
    if (!user) return;
    activiteService.resume({ messagesDepuis: lire(CLE_MESSAGES), choraleDepuis: lire(CLE_CHORALE) })
      .then(({ data }) => setActivite(data))
      .catch(() => {});
  }, [user]);

  const marquerMessagesVus = useCallback(() => {
    localStorage.setItem(CLE_MESSAGES, new Date().toISOString());
    setActivite((a) => (a ? { ...a, nouveauxMessages: 0 } : a));
  }, []);

  const marquerChoraleVue = useCallback(() => {
    localStorage.setItem(CLE_CHORALE, new Date().toISOString());
    setActivite((a) => (a ? { ...a, nouveauxMessagesChorale: 0 } : a));
  }, []);

  useEffect(() => {
    rafraichir();
    const t = setInterval(rafraichir, 60000);
    const onFocus = () => rafraichir();
    window.addEventListener('focus', onFocus);
    return () => { clearInterval(t); window.removeEventListener('focus', onFocus); };
  }, [rafraichir]);

  return (
    <ActiviteContext.Provider value={{ activite, rafraichir, marquerMessagesVus, marquerChoraleVue }}>
      {children}
    </ActiviteContext.Provider>
  );
}

export const useActivite = () => useContext(ActiviteContext);
