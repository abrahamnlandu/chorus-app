export default function Loader({ label = 'Chargement...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4 text-cream-400">
      <div className="w-10 h-10 rounded-full border-2 border-navy-700 border-t-coral-500 animate-spin" />
      <p className="text-sm">{label}</p>
    </div>
  );
}
