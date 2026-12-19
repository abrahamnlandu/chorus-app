import { useEffect, useRef, useState } from 'react';
import { Mic, Square, RotateCcw } from 'lucide-react';

const duree = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/** Enregistre la voix depuis le micro du téléphone ou de l'ordinateur et renvoie un fichier audio */
export default function Enregistreur({ onFichier }) {
  const [etat, setEtat] = useState('pret'); // pret | enregistre | termine | erreur
  const [secondes, setSecondes] = useState(0);
  const [url, setUrl] = useState(null);
  const recRef = useRef(null);
  const morceaux = useRef([]);
  const minuteur = useRef(null);
  const flux = useRef(null);

  useEffect(() => () => {
    clearInterval(minuteur.current);
    flux.current?.getTracks().forEach((t) => t.stop());
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  const demarrer = async () => {
    try {
      flux.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ['audio/webm', 'audio/mp4', 'audio/ogg'].find((t) => window.MediaRecorder?.isTypeSupported?.(t)) || '';
      const rec = new MediaRecorder(flux.current, type ? { mimeType: type } : undefined);
      morceaux.current = [];
      rec.ondataavailable = (e) => e.data.size && morceaux.current.push(e.data);
      rec.onstop = () => {
        const mime = rec.mimeType || 'audio/webm';
        const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(morceaux.current, { type: mime });
        const fichier = new File([blob], `enregistrement-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.${ext}`, { type: mime });
        setUrl(URL.createObjectURL(blob));
        setEtat('termine');
        flux.current?.getTracks().forEach((t) => t.stop());
        onFichier(fichier);
      };
      rec.start();
      recRef.current = rec;
      setSecondes(0);
      setEtat('enregistre');
      minuteur.current = setInterval(() => setSecondes((s) => s + 1), 1000);
    } catch {
      setEtat('erreur');
    }
  };

  const arreter = () => { clearInterval(minuteur.current); recRef.current?.stop(); };
  const recommencer = () => { if (url) URL.revokeObjectURL(url); setUrl(null); onFichier(null); setEtat('pret'); };

  if (etat === 'erreur') {
    return <p className="text-sm text-rose-300">Le micro n'est pas accessible. Autorisez l'accès au micro dans le navigateur, ou envoyez plutôt un fichier audio.</p>;
  }

  return (
    <div className="surface p-4">
      {etat === 'pret' && (
        <button type="button" onClick={demarrer} className="w-full flex items-center justify-center gap-3 py-3 rounded-lg bg-coral-500/10 border border-coral-500/30 text-coral-200 font-semibold hover:bg-coral-500/20 transition-colors">
          <Mic size={18} /> Commencer l'enregistrement
        </button>
      )}
      {etat === 'enregistre' && (
        <div className="flex items-center gap-4">
          <span className="relative flex w-3 h-3">
            <span className="absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75 animate-ping" />
            <span className="relative inline-flex w-3 h-3 rounded-full bg-rose-500" />
          </span>
          <span className="font-display text-2xl text-cream-50 tabular-nums">{duree(secondes)}</span>
          <span className="text-sm text-cream-400">Enregistrement en cours…</span>
          <button type="button" onClick={arreter} className="btn-primary ml-auto"><Square size={14} /> Arrêter</button>
        </div>
      )}
      {etat === 'termine' && url && (
        <div className="space-y-3">
          <audio controls src={url} className="audio" />
          <div className="flex items-center justify-between text-sm">
            <span className="text-sage-300">Enregistrement prêt ({duree(secondes)})</span>
            <button type="button" onClick={recommencer} className="btn-ghost btn-sm"><RotateCcw size={14} /> Recommencer</button>
          </div>
        </div>
      )}
    </div>
  );
}
