import { useState } from 'react';
import { Copy, Mail, Download, MessageCircle, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from './Modal';

/** Texte modifiable, prêt à copier ou à envoyer par WhatsApp ou par email */
export function PanneauTexte({ titre, texteInitial }) {
  const [texte, setTexte] = useState(texteInitial);
  const [copie, setCopie] = useState(false);

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(texte);
      setCopie(true);
      toast.success('Texte copié : collez-le dans WhatsApp ou dans un email');
      setTimeout(() => setCopie(false), 2000);
    } catch {
      toast.error('Copie impossible : sélectionnez le texte et copiez-le à la main');
    }
  };
  const telecharger = () => {
    const url = URL.createObjectURL(new Blob([texte], { type: 'text/plain;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `${titre.replace(/[\\/:*?"<>|]/g, '')}.txt` });
    a.click();
    URL.revokeObjectURL(url);
  };
  // Dans un email, pas de mise en forme WhatsApp (*gras*)
  const texteEmail = texte.replace(/\*([^*\n]+)\*/g, '$1');

  return (
    <div className="space-y-4">
      <textarea className="input font-mono text-xs leading-relaxed min-h-[18rem]" value={texte} onChange={(e) => setTexte(e.target.value)} />
      <p className="hint">Vous pouvez retoucher le texte avant de l'envoyer. Les mots entre *astérisques* s'affichent en gras dans WhatsApp.</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button type="button" onClick={copier} className="btn-primary justify-center">{copie ? <Check size={16} /> : <Copy size={16} />} Copier</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(texte)}`} target="_blank" rel="noreferrer" className="btn-secondary justify-center"><MessageCircle size={16} /> WhatsApp</a>
        <a href={`mailto:?subject=${encodeURIComponent(titre)}&body=${encodeURIComponent(texteEmail)}`} className="btn-secondary justify-center"><Mail size={16} /> Email</a>
        <button type="button" onClick={telecharger} className="btn-secondary justify-center"><Download size={16} /> Fichier .txt</button>
      </div>
    </div>
  );
}

export default function PartageTexte({ titre, texte, onClose }) {
  return (
    <Modal title="Exporter en texte" onClose={onClose} size="max-w-2xl">
      <div className="p-6"><PanneauTexte titre={titre} texteInitial={texte} /></div>
    </Modal>
  );
}
