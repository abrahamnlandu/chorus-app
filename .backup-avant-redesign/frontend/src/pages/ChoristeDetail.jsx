import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Phone, Mail, MapPin, Calendar } from 'lucide-react';
import { choristeService } from '../services/choristeService';

export default function ChoristeDetail() {
  const { id } = useParams();
  const [c, setC] = useState(null);

  useEffect(() => {
    choristeService.getOne(id).then(({ data }) => setC(data));
  }, [id]);

  if (!c) return <p>Chargement...</p>;

  const pupitreColors = {
    Soprano: 'bg-pink-100 text-pink-800',
    Alto: 'bg-purple-100 text-purple-800',
    Tenor: 'bg-blue-100 text-blue-800',
    Basse: 'bg-emerald-100 text-emerald-800'
  };

  return (
    <div className="space-y-6">
      <Link to="/choristes" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900">
        <ArrowLeft size={18} /> Retour aux choristes
      </Link>

      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary-100 to-primary-300 text-primary-700 flex items-center justify-center font-bold text-4xl">
            {c.nom.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">{c.genre} {c.prenom} {c.nom}</h1>
            <div className="flex gap-2 mt-2">
              <span className={`badge ${pupitreColors[c.pupitre]}`}>{c.pupitre}</span>
              {c.actif ? <span className="badge bg-emerald-100 text-emerald-700">Actif</span> : <span className="badge bg-gray-100 text-gray-600">Inactif</span>}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 pt-6 border-t">
          {c.telephone && (
            <div className="flex items-center gap-3 text-gray-700">
              <Phone size={18} className="text-gray-400" /> {c.telephone}
            </div>
          )}
          {c.email && (
            <div className="flex items-center gap-3 text-gray-700">
              <Mail size={18} className="text-gray-400" /> {c.email}
            </div>
          )}
          {c.adresse && (
            <div className="flex items-center gap-3 text-gray-700">
              <MapPin size={18} className="text-gray-400" /> {c.adresse}
            </div>
          )}
          {c.dateNaissance && (
            <div className="flex items-center gap-3 text-gray-700">
              <Calendar size={18} className="text-gray-400" /> Né(e) le {new Date(c.dateNaissance).toLocaleDateString('fr-FR')}
            </div>
          )}
        </div>

        {c.notes && (
          <div className="mt-6 pt-6 border-t">
            <h3 className="font-semibold mb-2">Notes</h3>
            <p className="text-gray-600">{c.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}