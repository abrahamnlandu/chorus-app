import { Music2 } from 'lucide-react';

export default function Logo({ compact = false, size = 'md' }) {
  const box = size === 'lg' ? 'w-16 h-16 rounded-2xl' : 'w-10 h-10 rounded-xl';
  const icon = size === 'lg' ? 30 : 20;
  return (
    <div className="flex items-center gap-3">
      <div className={`${box} flex items-center justify-center bg-gradient-to-br from-coral-400 to-coral-600 text-navy-950 shadow-glow`}>
        <Music2 size={icon} strokeWidth={2.4} />
      </div>
      {!compact && (
        <div className="leading-tight">
          <p className="font-display text-xl font-semibold text-cream-50">Chorus</p>
          <p className="text-[11px] uppercase tracking-[0.2em] text-cream-400">Gestion de chorale</p>
        </div>
      )}
      {compact && <p className="font-display text-lg font-semibold text-cream-50">Chorus</p>}
    </div>
  );
}
