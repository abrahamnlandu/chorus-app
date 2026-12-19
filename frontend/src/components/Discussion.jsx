import { useEffect, useRef } from 'react';
import { Send } from 'lucide-react';

/* Éléments communs aux discussions (chorale, messages privés) */

export const jourLabel = (d) => {
  const x = new Date(d);
  const auj = new Date();
  const hier = new Date(); hier.setDate(auj.getDate() - 1);
  if (x.toDateString() === auj.toDateString()) return 'Aujourd\'hui';
  if (x.toDateString() === hier.toDateString()) return 'Hier';
  return x.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
};
export const heure = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

/** Zone de saisie qui s'agrandit avec le texte ; Entrée envoie, Maj + Entrée va à la ligne */
export function ZoneSaisie({ valeur, onChange, onEnvoyer, envoi, placeholder, max = 2000 }) {
  const ref = useRef(null);
  useEffect(() => {
    const z = ref.current;
    if (!z) return;
    z.style.height = 'auto';
    z.style.height = `${z.scrollHeight + 2}px`;
  }, [valeur]);
  return (
    <form onSubmit={(e) => { e.preventDefault(); onEnvoyer(); }} className="border-t border-navy-700/60 p-3 sm:p-4">
      <div className="flex items-end gap-3">
        <textarea
          ref={ref}
          rows={2}
          maxLength={max}
          value={valeur}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onEnvoyer(); } }}
          placeholder={placeholder}
          className="input flex-1 w-full min-w-0 resize-none min-h-[64px] max-h-64 leading-relaxed"
        />
        <button type="submit" disabled={envoi || !valeur.trim()} className="btn-primary h-[46px] shrink-0" aria-label="Envoyer">
          <Send size={16} /> <span className="hidden sm:inline">Envoyer</span>
        </button>
      </div>
      <p className="text-[11px] text-navy-400 mt-1.5 ml-1">Entrée pour envoyer · Maj + Entrée pour aller à la ligne</p>
    </form>
  );
}
