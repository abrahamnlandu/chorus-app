import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * Bloque le défilement de la page tant qu'une fenêtre est ouverte
 * (compteur : plusieurs fenêtres peuvent être ouvertes l'une sur l'autre).
 */
let ouvertes = 0;
export function useBlocageDefilement(actif = true) {
  useEffect(() => {
    if (!actif) return undefined;
    if (ouvertes++ === 0) {
      const barre = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = 'hidden';
      if (barre > 0) document.body.style.paddingRight = `${barre}px`;
    }
    return () => {
      if (--ouvertes === 0) {
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
      }
    };
  }, [actif]);
}

/**
 * Affiche son contenu directement dans <body>, par-dessus l'écran visible :
 * un parent animé ou flouté ne peut plus le repousser en bas de la page.
 */
export function Calque({ children }) {
  useBlocageDefilement();
  return createPortal(children, document.body);
}

export default function Modal({ title, onClose, children, size = 'max-w-md' }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <Calque>
      <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
        <div className={`modal ${size}`} role="dialog" aria-modal="true">
          <div className="modal-header">
            <h2 className="modal-title">{title}</h2>
            <button type="button" onClick={onClose} className="icon-btn" aria-label="Fermer"><X size={20} /></button>
          </div>
          {children}
        </div>
      </div>
    </Calque>
  );
}
