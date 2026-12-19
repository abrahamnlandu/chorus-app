import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { activiteService } from '../services/activiteService';
import { useAuth } from './AuthContext';

const ActiviteContext = createContext({ activite: null, rafraichir: () => {}, marquerMessagesVus: () => {} });
const CLE_MESSAGES = 'chorus.messagesVus';

/** Compteurs « à traiter » de l'utilisateur, rafraîchis toutes les minutes */
export function ActiviteProvider({ children }) {
  const { user } = useAuth();
  const [activite, setActivite] = useState(null);

  const rafraichir = useCallback(() => {
    if (!user) return;
    activiteService.resume({ messagesDepuis: localStorage.getItem(CLE_MESSAGES) || undefined })
      .then(({ data }) => setActivite(data))
      .catch(() => {});
  }, [user]);

  const marquerMessagesVus = useCallback(() => {
    localStorage.setItem(CLE_MESSAGES, new Date().toISOString());
    setActivite((a) => (a ? { ...a, nouveauxMessages: 0 } : a));
  }, []);

  useEffect(() => {
    rafraichir();
    const t = setInterval(rafraichir, 60000);
    const onFocus = () => rafraichir();
    window.addEventListener('focus', onFocus);
    return () => { clearInterval(t); window.removeEventListener('focus', onFocus); };
  }, [rafraichir]);

  return (
    <ActiviteContext.Provider value={{ activite, rafraichir, marquerMessagesVus }}>
      {children}
    </ActiviteContext.Provider>
  );
}

export const useActivite = () => useContext(ActiviteContext);
