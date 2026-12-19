import { useRef, useState } from 'react';
import { UploadCloud, FileCheck2 } from 'lucide-react';
import { tailleFichier } from '../theme';

export function PageHeader({ eyebrow, title, subtitle, children }) {
  return (
    <div className="page-header">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle max-w-2xl">{subtitle}</p>}
      </div>
      {children && <div className="flex gap-2 flex-wrap shrink-0">{children}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, children }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon"><Icon size={28} /></div>
      <h3 className="section-title mb-1">{title}</h3>
      {text && <p className="muted max-w-md mx-auto">{text}</p>}
      {children && <div className="mt-6 flex justify-center gap-2">{children}</div>}
    </div>
  );
}

/** Zone de dépôt de fichier (clic ou glisser-déposer) */
export function FileDrop({ accept, file, onFile, label, hint }) {
  const ref = useRef(null);
  const [survol, setSurvol] = useState(false);
  return (
    <div
      className={`dropzone ${survol ? 'border-coral-500/70 bg-coral-500/5' : ''}`}
      onClick={() => ref.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setSurvol(true); }}
      onDragLeave={() => setSurvol(false)}
      onDrop={(e) => { e.preventDefault(); setSurvol(false); if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]); }}
      role="button"
      tabIndex={0}
    >
      <input ref={ref} type="file" accept={accept} className="hidden" onChange={(e) => e.target.files[0] && onFile(e.target.files[0])} />
      {file ? (
        <>
          <FileCheck2 size={26} className="text-sage-300" />
          <p className="text-sm font-semibold text-cream-50 break-all">{file.name}</p>
          <p className="text-xs text-cream-400">{tailleFichier(file.size)} · cliquez pour changer</p>
        </>
      ) : (
        <>
          <UploadCloud size={26} className="text-coral-400" />
          <p className="text-sm font-semibold text-cream-100">{label}</p>
          {hint && <p className="text-xs text-cream-400">{hint}</p>}
        </>
      )}
    </div>
  );
}

export function ProgressUpload({ value }) {
  if (value === null || value === undefined) return null;
  return (
    <div>
      <div className="flex justify-between text-xs text-cream-400 mb-1"><span>Envoi en cours…</span><span>{value}%</span></div>
      <div className="progress h-1.5"><div className="progress-bar" style={{ width: `${value}%` }} /></div>
    </div>
  );
}
