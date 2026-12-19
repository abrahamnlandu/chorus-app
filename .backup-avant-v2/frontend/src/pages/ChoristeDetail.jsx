import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Phone, Mail, MapPin, Calendar } from 'lucide-react';
import { choristeService } from '../services/choristeService';
import Loader from '../components/Loader';
import { pupitreTag, initiale } from '../theme';

export default function ChoristeDetail() {
  const { id } = useParams();
  const [c, setC] = useState(null);

  useEffect(() => {
    choristeService.getOne(id).then(({ data }) => setC(data));
  }, [id]);

  if (!c) return <Loader />;

  const infos = [
    c.telephone && { icon: Phone, label: 'Téléphone', value: c.telephone },
    c.email && { icon: Mail, label: 'Email', value: c.email },
    c.adresse && { icon: MapPin, label: 'Adresse', value: c.adresse },
    c.dateNaissance && { icon: Calendar, label: 'Date de naissance', value: new Date(c.dateNaissance).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) }
  ].filter(Boolean);

  return (
    <div className="space-y-8">
      <Link to="/choristes" className="back-link">
        <ArrowLeft size={16} /> Retour aux choristes
      </Link>

      <div className="card relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-coral-500/10 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="avatar w-24 h-24 text-4xl ring-2 ring-coral-500/40">{initiale(c.nom)}</div>
          <div className="flex-1">
            <p className="eyebrow mb-1">{c.genre}</p>
            <h1 className="page-title">{c.prenom} {c.nom}</h1>
            <div className="flex gap-2 mt-3">
              <span className={pupitreTag[c.pupitre]}>{c.pupitre}</span>
              {c.actif ? <span className="tag-sage">Actif</span> : <span className="tag-muted">Inactif</span>}
            </div>
          </div>
        </div>

        {infos.length > 0 && (
          <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-3 mt-8 pt-6 divider">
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
        )}

        {c.notes && (
          <div className="relative mt-6 pt-6 divider">
            <h3 className="section-title mb-2">Notes</h3>
            <p className="text-cream-300 leading-relaxed">{c.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}
