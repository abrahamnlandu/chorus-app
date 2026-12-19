import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Printer, CheckCircle2, HelpCircle, XCircle, Info } from 'lucide-react';
import { presenceService } from '../services/presenceService';
import { choristeService } from '../services/choristeService';
import { PageHeader } from '../components/ui';
import Loader from '../components/Loader';
import { PUPITRES, pupitreTag, initiale, nomComplet, isoJour, formatDate, estVoix } from '../theme';

// Prochain jour de culte (mercredi, jeudi ou dimanche)
function prochainCulte() {
  const d = new Date();
  for (let i = 0; i < 7; i++) {
    const x = new Date(d); x.setDate(d.getDate() + i);
    if ([3, 4, 0].includes(x.getDay())) return isoJour(x);
  }
  return isoJour(d);
}

const GROUPES = [...PUPITRES, 'Instrumentale'];

export default function AptitudeService() {
  const [date, setDate] = useState(prochainCulte());
  const [seuil, setSeuil] = useState(1);
  const [presences, setPresences] = useState(null);
  const [choristes, setChoristes] = useState([]);

  useEffect(() => {
    Promise.all([presenceService.getAll(), choristeService.getAll({ actif: true })]).then(([p, c]) => {
      setPresences(p.data); setChoristes(c.data);
    });
  }, []);

  // Répétitions des 7 jours précédant le culte (le dimanche après-culte de la semaine d'avant compte)
  const repetitions = useMemo(() => {
    if (!presences) return [];
    const fin = new Date(`${date}T00:00:00Z`);
    const debut = new Date(fin); debut.setUTCDate(fin.getUTCDate() - 7);
    return presences.filter((p) => {
      const d = new Date(p.date);
      return p.type !== 'Culte' && p.type !== 'Autre' && d >= debut && d < fin;
    }).sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [presences, date]);

  const bilan = useMemo(() => choristes.map((c) => {
    let present = 0, excuse = 0, pointe = 0;
    repetitions.forEach((r) => {
      const dans = (l) => l?.some((x) => (x._id || x) === c._id);
      if (dans(r.choristesPresents)) { present++; pointe++; }
      else if (dans(r.choristesExcuses)) { excuse++; pointe++; }
      else if (dans(r.choristesAbsents)) pointe++;
    });
    const requis = Math.min(seuil, repetitions.length);
    const statut = repetitions.length === 0 ? 'inconnu'
      : present >= requis ? 'apte'
        : present + excuse >= requis ? 'confirmer'
          : 'non';
    return { ...c, present, excuse, pointe, statut, groupe: estVoix(c) && c.pupitre ? c.pupitre : 'Instrumentale' };
  }), [choristes, repetitions, seuil]);

  const compte = (s) => bilan.filter((b) => b.statut === s).length;
  const titreJour = formatDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  if (!presences) return <Loader />;

  return (
    <div className="space-y-8">
      <Link to="/presences" className="back-link print:hidden"><ArrowLeft size={16} /> Présences</Link>
      <PageHeader
        eyebrow="Présences"
        title="Aptitude au service"
        subtitle="Qui peut servir au culte, d'après la présence aux répétitions des sept jours précédents."
      >
        <button onClick={() => window.print()} className="btn-secondary print:hidden"><Printer size={16} /> Imprimer la liste</button>
      </PageHeader>

      <div className="card flex flex-col md:flex-row md:items-end gap-5 print:hidden">
        <div>
          <label className="label">Culte du</label>
          <input type="date" className="input md:w-56" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <label className="label">Présence exigée</label>
          <div className="segmented">
            {[1, 2, 3].map((n) => (
              <button key={n} onClick={() => setSeuil(n)} className={`segment ${seuil === n ? 'segment-active' : ''}`}>
                {n === 1 ? 'Au moins 1 répétition' : `${n} répétitions`}
              </button>
            ))}
          </div>
        </div>
        <div className="md:ml-auto text-sm text-cream-400">
          {repetitions.length === 0 ? 'Aucune répétition pointée' : `${repetitions.length} répétition${repetitions.length > 1 ? 's' : ''} prise${repetitions.length > 1 ? 's' : ''} en compte :`}
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {repetitions.map((r) => (
              <Link key={r._id} to={`/presences/${r._id}`} className="tag-sky capitalize">{formatDate(r.date, { weekday: 'short', day: 'numeric' })}</Link>
            ))}
          </div>
        </div>
      </div>

      {repetitions.length === 0 ? (
        <div className="callout-info">
          <Info size={18} className="text-sky-300 shrink-0 mt-0.5" />
          <p>Aucune liste de présence de répétition n'a été faite dans les sept jours qui précèdent le culte du <span className="capitalize">{titreJour}</span>. Faites les pointages du mardi, du samedi et du dimanche pour obtenir la liste.</p>
        </div>
      ) : (
        <>
          <h2 className="hidden print:block font-display text-2xl text-black">Liste de service : culte du {titreJour}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              ['apte', 'Aptes à servir', CheckCircle2, 'tile-sage', 'text-sage-300'],
              ['confirmer', 'À confirmer (excusés)', HelpCircle, 'tile-gold', 'text-gold-300'],
              ['non', 'Ne servent pas', XCircle, 'tile-coral', 'text-rose-300']
            ].map(([k, l, Icon, tile, ton]) => (
              <div key={k} className="card flex items-center gap-4">
                <div className={tile}><Icon size={20} /></div>
                <div>
                  <p className={`stat-value ${ton}`}>{compte(k)}</p>
                  <p className="text-sm text-cream-400">{l}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {GROUPES.map((g) => {
              const liste = bilan.filter((b) => b.groupe === g).sort((a, b) => ['apte', 'confirmer', 'non'].indexOf(a.statut) - ['apte', 'confirmer', 'non'].indexOf(b.statut));
              if (!liste.length) return null;
              return (
                <div key={g} className="card break-inside-avoid">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="section-title">{g === 'Instrumentale' ? 'Chorale instrumentale' : g}</h3>
                    <span className={g === 'Instrumentale' ? 'tag-sky' : pupitreTag[g]}>{liste.filter((x) => x.statut === 'apte').length} / {liste.length} aptes</span>
                  </div>
                  <ul className="space-y-1.5">
                    {liste.map((c) => (
                      <li key={c._id} className={`flex items-center gap-3 px-3 py-2 rounded-lg ${c.statut === 'apte' ? 'bg-sage-400/5' : c.statut === 'confirmer' ? 'bg-gold-400/5' : 'opacity-60'}`}>
                        {c.statut === 'apte' ? <CheckCircle2 size={16} className="text-sage-300 shrink-0" /> : c.statut === 'confirmer' ? <HelpCircle size={16} className="text-gold-300 shrink-0" /> : <XCircle size={16} className="text-rose-300 shrink-0" />}
                        <div className="avatar w-7 h-7 text-xs print:hidden">{initiale(c.nom)}</div>
                        <span className="flex-1 text-sm font-medium text-cream-100 truncate">{nomComplet(c)}{c.instrument && <span className="text-cream-400"> · {c.instrument}</span>}</span>
                        <span className="text-xs text-cream-400 tabular-nums whitespace-nowrap">{c.present}/{repetitions.length} présent{c.present > 1 ? 's' : ''}{c.excuse ? ` · ${c.excuse} exc.` : ''}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
