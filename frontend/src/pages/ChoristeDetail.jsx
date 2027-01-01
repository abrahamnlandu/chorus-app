import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Phone, Mail, MapPin, Cake, Heart, Guitar, Briefcase, Pencil, CalendarCheck } from 'lucide-react';
import { choristeService } from '../services/choristeService';
import { presenceService } from '../services/presenceService';
import { useAuth } from '../context/AuthContext';
import { peut } from '../utils/roles';
import ChoristeForm from '../components/ChoristeForm';
import Loader from '../components/Loader';
import { pupitreTag, initiale, age, trancheAge, formatDate, libelleSections, genreCourt, apprentissageDe, libelleApprenant } from '../theme';

export default function ChoristeDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [c, setC] = useState(null);
  const [historique, setHistorique] = useState([]);
  const [edition, setEdition] = useState(false);

  const charger = () => choristeService.getOne(id).then(({ data }) => setC(data));
  useEffect(() => {
    charger();
    if (peut(user, 'presences.voir')) {
      presenceService.getAll().then(({ data }) => {
        const dans = (l) => l?.some((x) => (x._id || x) === id);
        setHistorique(data.map((p) => ({
          ...p,
          etat: dans(p.choristesRetard) ? 'En retard' : dans(p.choristesPresents) ? 'Présent' : dans(p.choristesExcuses) ? 'Excusé' : dans(p.choristesAbsents) ? 'Absent' : null
        })).filter((p) => p.etat).slice(0, 12));
      });
    }
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!c) return <Loader />;

  const infos = [
    c.telephone && { icon: Phone, label: 'Téléphone', value: <a href={`tel:${c.telephone}`} className="hover:text-coral-300">{c.telephone}</a> },
    c.email && { icon: Mail, label: 'Email', value: <a href={`mailto:${c.email}`} className="hover:text-coral-300">{c.email}</a> },
    c.adresse && { icon: MapPin, label: 'Adresse', value: c.adresse },
    c.dateNaissance && { icon: Cake, label: 'Naissance', value: `${new Date(c.dateNaissance).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })} · ${age(c.dateNaissance)} ans (${trancheAge(c.dateNaissance)})` },
    { icon: Heart, label: 'État civil', value: c.etatCivil || 'Non renseigné' },
    c.instrument && { icon: Guitar, label: 'Instrument', value: c.instrument },
    { icon: Briefcase, label: 'Fonction', value: c.fonction || 'Choriste' }
  ].filter(Boolean);

  // Assiduité : les retards comptent comme présences, les absences excusées ne sont pas comptées
  const presents = historique.filter((h) => ['Présent', 'En retard'].includes(h.etat)).length;
  const comptees = historique.filter((h) => h.etat !== 'Excusé').length;
  const taux = comptees ? Math.round((presents / comptees) * 100) : null;

  return (
    <div className="space-y-6">
      <Link to="/choristes" className="back-link"><ArrowLeft size={16} /> Retour aux choristes</Link>

      <div className="card relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-coral-500/10 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="avatar w-24 h-24 text-4xl ring-2 ring-coral-500/40">{initiale(c.nom)}</div>
          <div className="flex-1">
            <p className="eyebrow mb-1">{genreCourt(c.genre)} · {libelleSections(c)}</p>
            <h1 className="page-title">{c.prenom} {c.nom}</h1>
            <div className="flex flex-wrap gap-2 mt-3">
              {c.pupitre && <span className={pupitreTag[c.pupitre]}>{c.pupitre}</span>}
              {apprentissageDe(c).map((s) => <span key={s} className="tag-gold">{libelleApprenant(s)}</span>)}
              {c.actif ? <span className="tag-sage">Actif</span> : <span className="tag-muted">Inactif</span>}
              {c.dateAdhesion && <span className="tag-muted">Membre depuis {new Date(c.dateAdhesion).getFullYear()}</span>}
            </div>
          </div>
          {peut(user, 'choristes.gerer') && <button onClick={() => setEdition(true)} className="btn-secondary self-start"><Pencil size={16} /> Modifier</button>}
        </div>

        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-8 pt-6 divider">
          {infos.map(({ icon: Icon, label, value }) => (
            <div key={label} className="surface p-4 flex items-center gap-4">
              <div className="tile-cream w-10 h-10"><Icon size={18} /></div>
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-cream-400">{label}</p>
                <p className="text-cream-100 truncate">{value}</p>
              </div>
            </div>
          ))}
        </div>

        {c.notes && (
          <div className="relative mt-6 pt-6 divider">
            <h3 className="section-title mb-2">Notes</h3>
            <p className="text-cream-300 leading-relaxed whitespace-pre-line">{c.notes}</p>
          </div>
        )}
      </div>

      {peut(user, 'presences.voir') && (
        <div className="card">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="tile-sage w-9 h-9"><CalendarCheck size={16} /></div>
              <h2 className="section-title">Présences récentes</h2>
            </div>
            {taux !== null && <span className="text-sm text-cream-300">{presents} / {historique.length} · <strong className="text-cream-50">{taux}%</strong></span>}
          </div>
          {historique.length === 0 ? <p className="text-sm text-cream-400">Aucun pointage pour ce choriste.</p> : (
            <div className="flex flex-wrap gap-2">
              {historique.map((h) => (
                <Link key={h._id} to={`/presences/${h._id}`} title={`${h.type} · ${h.etat}`}
                  className={`px-3 py-2 rounded-lg border text-xs transition-colors hover:border-navy-500 ${h.etat === 'Présent' ? 'border-sage-400/30 bg-sage-400/5' : h.etat === 'En retard' ? 'border-coral-400/30 bg-coral-400/5' : h.etat === 'Excusé' ? 'border-gold-400/30 bg-gold-400/5' : 'border-rose-400/30 bg-rose-400/5'}`}>
                  <p className="font-semibold text-cream-100 capitalize">{formatDate(h.date, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
                  <p className={h.etat === 'Présent' ? 'text-sage-300' : h.etat === 'En retard' ? 'text-coral-300' : h.etat === 'Excusé' ? 'text-gold-300' : 'text-rose-300'}>{h.etat}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {edition && <ChoristeForm choriste={c} onClose={() => setEdition(false)} onSaved={() => { setEdition(false); charger(); }} />}
    </div>
  );
}
