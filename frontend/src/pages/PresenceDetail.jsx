import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Check, X, AlertCircle, Clock, Mic2, Pencil, ClipboardCheck, Printer, FileText } from 'lucide-react';
import PartageTexte from '../components/PartageTexte';
import { imprimerFeuillePresence, lirePresence, dirigeantDe, textePresence } from '../utils/impression';
import { presenceService } from '../services/presenceService';
import { useAuth } from '../context/AuthContext';
import { peut } from '../utils/roles';
import Loader from '../components/Loader';
import { typeTag, initiale, nomComplet, groupesAppel, estRepetition } from '../theme';

function Section({ title, list, icon: Icon, tile, accent, retards, section }) {
  let n = 0;
  return (
    <div className="card">
      <div className="flex items-center gap-3 mb-4">
        <div className={`${tile} w-9 h-9`}><Icon size={16} /></div>
        <h3 className="section-title">{title}</h3>
        <span className={`ml-auto font-display text-2xl font-semibold ${accent}`}>{list.length}</span>
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-cream-400">Aucun</p>
      ) : (
        <div className="space-y-5">
          {groupesAppel(list, section).map(([g, membres]) => (
            <div key={g}>
              <p className="text-xs font-semibold uppercase tracking-wider text-cream-400 mb-2">{g} <span className="text-navy-400">· {membres.length}</span></p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {membres.map((c) => (
                  <div key={c._id} className="surface flex items-center gap-3 p-2.5">
                    <span className="w-6 text-right text-xs text-cream-400 tabular-nums">{++n}.</span>
                    <div className="avatar w-8 h-8 text-sm">{initiale(c.prenom || c.nom)}</div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-cream-50 truncate">{nomComplet(c)}</p>
                      {retards?.has(c._id) && <p className="text-xs text-coral-300 flex items-center gap-1"><Clock size={11} /> Arrivé en retard</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const dateHeure = (d) => new Date(d).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function PresenceDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [p, setP] = useState(null);
  const [texte, setTexte] = useState(null);

  useEffect(() => {
    presenceService.getOne(id).then(({ data }) => setP(data));
  }, [id]);

  if (!p) return <Loader />;

  const retards = new Set((p.choristesRetard || []).map((c) => c._id));
  const presents = p.choristesPresents.length;
  const base = presents + p.choristesAbsents.length;
  const taux = base ? Math.round((presents / base) * 100) : 0;
  const dirigePar = dirigeantDe(p) || null;

  const imprimerListe = () => imprimerFeuillePresence({
    ...lirePresence(p),
    date: p.date, type: p.type, titre: `Liste de présence — ${p.titre || p.type}`, section: p.section,
    dirigeant: dirigePar, observations: p.observations,
    enregistrePar: p.createdBy?.nom
  });

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-3">
        <Link to="/presences" className="back-link"><ArrowLeft size={16} /> Retour aux présences</Link>
        <div className="flex flex-wrap gap-2 justify-end">
          <button onClick={() => setTexte(textePresence(p))} className="btn-secondary btn-sm"><FileText size={14} /> Texte</button>
          <button onClick={imprimerListe} className="btn-secondary btn-sm"><Printer size={14} /> Imprimer / PDF</button>
          {(peut(user, 'presences.pointer') || p.createdBy?._id === (user?._id || user?.id)) && (
            <Link to={`/presences/${p._id}/modifier`} className="btn-secondary btn-sm"><Pencil size={14} /> Modifier</Link>
          )}
        </div>
      </div>

      <div className="card">
        <div className="flex flex-wrap items-start gap-6">
          <div className="flex-1 min-w-[16rem]">
            <span className={typeTag[p.type] || 'tag-muted'}>{p.type}</span>{estRepetition(p.type) && p.apprenants && <span className="tag-gold ml-2">Avec les apprenants</span>}
            <h1 className="page-title mt-3">{p.titre || p.type}</h1>
            <p className="page-subtitle capitalize">
              {new Date(p.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              {p.section && p.section !== 'Toute la chorale' && <span className="normal-case"> · chorale {p.section === 'Voix' ? 'voix' : 'instrumentale'}</span>}
            </p>
          </div>
          <div className="text-right">
            <p className="font-display text-4xl font-semibold text-sage-300">{taux} %</p>
            <p className="text-xs text-cream-400">de présence (hors excusés)</p>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="surface p-3 flex items-center gap-3">
            <Mic2 size={18} className="text-coral-300 shrink-0" />
            <div>
              <dt className="text-xs text-cream-400">{p.type === 'Culte' ? 'Service dirigé par' : 'Répétition conduite par'}{(p.dirigeants?.length || 0) + (p.dirigeantsExternes?.length || 0) > 1 ? ' (plusieurs dirigeants)' : ''}</dt>
              <dd className="font-semibold text-cream-50">{dirigePar || <span className="text-cream-400 font-normal">Non précisé</span>}</dd>
            </div>
          </div>
          <div className="surface p-3 flex items-center gap-3">
            <ClipboardCheck size={18} className="text-sky-300 shrink-0" />
            <div>
              <dt className="text-xs text-cream-400">Pointage</dt>
              <dd className="text-cream-100">
                {p.createdBy?.nom ? <>Par <strong>{p.createdBy.nom}</strong>, le {dateHeure(p.createdAt)}</> : `Le ${dateHeure(p.createdAt)}`}
                {p.modifiePar?.nom && <span className="block text-xs text-cream-400">Modifié par {p.modifiePar.nom}, le {dateHeure(p.updatedAt)}</span>}
              </dd>
            </div>
          </div>
        </dl>

        {p.observations && (
          <blockquote className="mt-5 pl-4 border-l-2 border-coral-500/60 text-cream-300 italic whitespace-pre-line">{p.observations}</blockquote>
        )}
      </div>

      <Section title={retards.size ? `Présents (dont ${retards.size} en retard)` : 'Présents'} list={p.choristesPresents}
        icon={Check} tile="tile-sage" accent="text-sage-300" retards={retards} section={p.section} />
      <Section title="Absents" list={p.choristesAbsents} icon={X} tile="tile-coral" accent="text-rose-300" section={p.section} />
      <Section title="Excusés" list={p.choristesExcuses} icon={AlertCircle} tile="tile-gold" accent="text-gold-300" section={p.section} />

      {texte && <PartageTexte titre={`Présences — ${p.titre || p.type}`} texte={texte} onClose={() => setTexte(null)} />}
    </div>
  );
}
