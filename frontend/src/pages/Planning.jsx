import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft, ChevronRight, CalendarPlus, UserX, Pencil, ClipboardCheck, FileMusic, Clock,
  AlertTriangle, Guitar, Mic2, Trash2, Check, Hand, UserCog, Info, ListChecks, Hourglass, Mail, ListMusic, Flag, Users, GraduationCap
} from 'lucide-react';
import toast from 'react-hot-toast';
import { planningService } from '../services/planningService';
import { userService } from '../services/userService';
import { chantService } from '../services/chantService';
import { useAuth } from '../context/AuthContext';
import { useActivite } from '../context/ActiviteContext';
import { peut, estDirigeant, choralesDeUser, LIBELLE_CHORALE } from '../utils/roles';
import { organisePlanning, sectionsPointage } from '../utils/permissions';
import { ferieDu } from '../utils/joursFeries';
import { statutTag, typeTag, initiale, isoJour, lundiDe, formatDate, nomComplet } from '../theme';
import { PageHeader } from '../components/ui';
import Modal from '../components/Modal';
import Loader from '../components/Loader';

const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const A_REMPLACER = ['Remplaçant à désigner', 'À affecter'];

/** Semaines types affichées dans la colonne latérale (voir backend/src/controllers/planningController.js) */
const SEMAINE_TYPE = {
  Voix: [
    ['Mardi', 'Répétition de 15h30 à 17h30'],
    ['Mercredi', 'Culte : prestation de 15h45 à 16h00'],
    ['Jeudi', 'Culte : prestation de 15h45 à 16h00'],
    ['Samedi', 'Répétition de 15h00 à 17h30'],
    ['Dimanche', 'Culte : prestation de 08h 20 à 08h45, puis répétition de 13 h 00 à 15 h 00']
  ],
  Instrumentale: [
    ['Samedi', 'Répétition de 14h00 à 15h30'],
    ['Dimanche', 'Répétition après le culte, en général de 13h00 à 15h00']
  ]
};

function ajouterJours(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
const idDe = (v) => String(v?._id || v || '');
/** Tous les dirigeants d'une séance : le principal puis les autres */
const dirigeantsDe = (s) => [
  ...(s.dirigeant ? [{ user: s.dirigeant, reponse: s.statut === 'Confirmée' ? 'Disponible' : 'En attente', principal: true }] : []),
  ...(s.codirigeants || []).filter((c) => c.user).map((c) => ({ ...c, principal: false }))
];
const nomMembre = (u) => (u?.choristeId ? nomComplet(u.choristeId) : u?.nom || '');

export default function Planning() {
  const { user } = useAuth();
  const { rafraichir } = useActivite();
  const dirigeant = peut(user, 'planning.repondre');
  const chorales = choralesDeUser(user);
  const [chorale, setChorale] = useState(chorales[0]);
  const organise = organisePlanning(user, chorale);
  const [lundi, setLundi] = useState(lundiDe());
  const [seances, setSeances] = useState(null);
  const [equipe, setEquipe] = useState([]);
  const [membres, setMembres] = useState([]);
  const [chants, setChants] = useState([]);
  const [edition, setEdition] = useState(null);
  const [desistement, setDesistement] = useState(null);
  const [motif, setMotif] = useState('');
  const [nouvelle, setNouvelle] = useState(null);

  const dimanche = ajouterJours(lundi, 6);
  const moi = user?._id || user?.id;

  const charger = useCallback(() => {
    planningService.getAll({ debut: isoJour(lundi), fin: isoJour(dimanche), chorale })
      .then(({ data }) => setSeances(data))
      .catch(() => setSeances([]));
  }, [lundi, chorale]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setSeances(null); charger(); }, [charger]);
  useEffect(() => {
    userService.equipe().then(({ data }) => setEquipe(data)).catch(() => {});
    if (dirigeant || organise) chantService.getAll().then(({ data }) => setChants(data)).catch(() => {});
  }, [dirigeant, organise]);
  // Membres que l'on peut désigner pour pointer ou publier (chorale affichée)
  useEffect(() => {
    if (dirigeant || organise) userService.designables(chorale).then(({ data }) => setMembres(data)).catch(() => setMembres([]));
  }, [dirigeant, organise, chorale]);

  const dirigeants = equipe.filter(estDirigeant);

  const parJour = useMemo(() => {
    const m = {};
    (seances || []).forEach((s) => {
      const k = String(s.date).slice(0, 10);
      (m[k] = m[k] || []).push(s);
    });
    return m;
  }, [seances]);

  // Séances confiées à chaque dirigeant sur la semaine affichée (principal ou avec d'autres)
  const charge = useMemo(() => {
    const c = {};
    (seances || []).filter((s) => s.statut !== 'Annulée').forEach((s) => {
      dirigeantsDe(s).forEach(({ user: u }) => { c[u._id] = (c[u._id] || 0) + 1; });
    });
    return c;
  }, [seances]);

  const action = async (promesse, succes) => {
    try { await promesse; if (succes) toast.success(succes); charger(); rafraichir(); return true; }
    catch (err) { toast.error(err.response?.data?.message || 'Action impossible'); return false; }
  };

  const generer = (semaines) => action(
    planningService.generer({ debut: isoJour(lundi), semaines, chorale }).then(({ data }) => {
      if (!data.crees) throw { response: { data: { message: data.message } } };
      toast.success(data.message);
    }),
    null
  );

  const affecter = (s, dirigeantId) => {
    const d = dirigeants.find((x) => x._id === dirigeantId);
    return action(
      planningService.update(s._id, { dirigeant: dirigeantId || null }),
      !dirigeantId ? 'Affectation retirée' : dirigeantId === moi ? 'Vous dirigerez cette séance' : `Séance confiée à ${d?.nom}. Il a été prévenu.`
    );
  };

  const enregistrerEdition = async (e) => {
    e.preventDefault();
    const { _id, complet, dirigeant: d, codirigeants, pointeur, publieur, chants: cs, notes, ...reste } = edition;
    const donnees = complet
      ? { ...reste, notes, chants: cs, dirigeant: d || null, codirigeants, pointeur: pointeur || null, publieur: publieur || null }
      : { chants: cs, notes, pointeur: pointeur || null, publieur: publieur || null };
    delete donnees.type;
    if (await action(planningService.update(_id, donnees), 'Séance mise à jour')) setEdition(null);
  };

  const creer = async (e) => {
    e.preventDefault();
    if (await action(planningService.create(nouvelle), 'Séance ajoutée')) setNouvelle(null);
  };

  const confirmerDesistement = async (e) => {
    e.preventDefault();
    if (await action(planningService.indisponible(desistement._id, motif), 'Le responsable et les autres dirigeants ont été prévenus')) {
      setDesistement(null); setMotif('');
    }
  };

  const cetteSemaine = isoJour(lundi) === isoJour(lundiDe());
  const titreSemaine = `Du ${lundi.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} au ${dimanche.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`;
  const actives = (seances || []).filter((s) => s.statut !== 'Annulée');
  const aRemplacer = actives.filter((s) => s.statut === 'Remplaçant à désigner');
  const aAffecter = actives.filter((s) => s.statut === 'À affecter');
  const mesReponses = actives.filter((s) => (s.dirigeant?._id === moi && s.statut === 'En attente de réponse')
    || (s.codirigeants || []).some((c) => c.user?._id === moi && c.reponse === 'En attente'));
  const feriesSemaine = JOURS.map((_, i) => ferieDu(isoJour(ajouterJours(lundi, i)))).filter(Boolean);

  const ouvrirEdition = (s, complet) => setEdition({
    _id: s._id, complet, titre: s.titre || '', heure: s.heure || '', section: s.section, statut: s.statut,
    date: String(s.date).slice(0, 10), type: s.type,
    dirigeant: s.dirigeant?._id || '', codirigeants: (s.codirigeants || []).map((c) => idDe(c.user)).filter(Boolean),
    pointeur: s.pointeur?._id || '', publieur: s.publieur?._id || '', instrumentalePreste: !!s.instrumentalePreste, apprenants: !!s.apprenants,
    chants: (s.chants || []).map((c) => c._id), notes: s.notes || ''
  });

  const nouvelleSeance = (date = isoJour(lundi)) => setNouvelle({
    date, type: 'Répétition', section: chorale, heure: '', titre: ferieDu(date) ? `Culte — ${ferieDu(date)}` : '', dirigeant: '', codirigeants: [], apprenants: false
  });

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Vie de la chorale"
        title="Planning"
        subtitle={organise
          ? 'Organisez la semaine : affectez un ou plusieurs dirigeants à chaque répétition et à chaque culte. Chacun vous répond s\'il est disponible.'
          : dirigeant
            ? 'Les séances qui vous sont confiées. Indiquez si vous êtes disponible ; sinon, signalez-le à temps.'
            : 'Répétitions, cultes et dirigeants de la semaine.'}
      >
        {organise && (
          <button onClick={() => nouvelleSeance()} className="btn-secondary">
            <CalendarPlus size={16} /> Ajouter une séance
          </button>
        )}
      </PageHeader>

      {/* Chorale voix / instrumentale */}
      {chorales.length > 1 && (
        <div className="segmented">
          {chorales.map((c) => (
            <button key={c} onClick={() => setChorale(c)} className={`segment ${chorale === c ? 'segment-active' : ''}`}>
              {c === 'Voix' ? <Mic2 size={14} /> : <Guitar size={14} />} {LIBELLE_CHORALE[c]}
            </button>
          ))}
        </div>
      )}

      {/* Navigation entre semaines */}
      <div className="card py-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setLundi(ajouterJours(lundi, -7))} className="icon-btn" aria-label="Semaine précédente"><ChevronLeft size={18} /></button>
          <button onClick={() => setLundi(ajouterJours(lundi, 7))} className="icon-btn" aria-label="Semaine suivante"><ChevronRight size={18} /></button>
          {!cetteSemaine && <button onClick={() => setLundi(lundiDe())} className="btn-ghost btn-sm">Cette semaine</button>}
        </div>
        <div className="sm:ml-2 flex-1">
          <p className="font-display text-lg font-semibold text-cream-50">{titreSemaine}</p>
          {cetteSemaine && <p className="text-xs text-coral-300">Semaine en cours</p>}
        </div>
        {organise && actives.length > 0 && (
          <p className="text-sm text-cream-400">
            <span className="text-cream-100 font-semibold">{actives.length - aAffecter.length - aRemplacer.length}</span> / {actives.length} séances affectées
          </p>
        )}
      </div>

      {/* Ce qui demande une action */}
      {feriesSemaine.length > 0 && (
        <div className="callout-info">
          <Flag size={18} className="text-sky-300 shrink-0 mt-0.5" />
          <p>
            Jour férié cette semaine : <strong className="text-cream-50">{feriesSemaine.join(', ')}</strong>. Un culte a lieu ce jour-là ;
            s'il tombe un jour de culte, le culte a lieu le matin.
          </p>
        </div>
      )}
      {mesReponses.length > 0 && (
        <div className="callout-coral">
          <Hourglass size={18} className="text-coral-300 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-cream-50">{mesReponses.length === 1 ? 'Une séance vous a été confiée' : `${mesReponses.length} séances vous ont été confiées`}</p>
            <p className="text-cream-300 mt-0.5">L'organisateur attend votre réponse : « Je suis disponible » ou « Je ne suis pas disponible ».</p>
          </div>
        </div>
      )}
      {aRemplacer.length > 0 && (
        <div className="callout-warn">
          <AlertTriangle size={18} className="text-rose-300 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-cream-50">{aRemplacer.length === 1 ? 'Une séance attend un remplaçant' : `${aRemplacer.length} séances attendent un remplaçant`}</p>
            <p className="text-cream-300 mt-0.5">
              {organise
                ? 'Choisissez le remplaçant dans la liste « Affecter ». Les dirigeants qui se sont proposés apparaissent en premier.'
                : dirigeant
                  ? 'Si vous êtes libre, cliquez sur « Je peux remplacer » : l\'organisateur désignera le remplaçant.'
                  : 'L\'organisateur désignera un remplaçant.'}
            </p>
          </div>
        </div>
      )}
      {organise && aAffecter.length > 0 && aRemplacer.length === 0 && (
        <div className="callout-info">
          <Info size={18} className="text-sky-300 shrink-0 mt-0.5" />
          <p>{aAffecter.length === 1 ? 'Une séance n\'a pas encore de dirigeant.' : `${aAffecter.length} séances n'ont pas encore de dirigeant.`} Affectez-les depuis chaque séance.</p>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-6 items-start">
        {/* Jours de la semaine */}
        <div className="card p-0 overflow-hidden">
          {seances === null ? <Loader /> : seances.length === 0 ? (
            <div className="text-center py-16 px-6">
              <div className="empty-state-icon"><CalendarPlus size={28} /></div>
              <h3 className="section-title mb-1">Aucune séance prévue cette semaine pour la {LIBELLE_CHORALE[chorale].toLowerCase()}</h3>
              <p className="muted max-w-md mx-auto">
                {organise
                  ? chorale === 'Voix'
                    ? 'Créez la semaine type en un clic : répétitions du mardi, du samedi et du dimanche, cultes du mercredi, du jeudi et du dimanche, et culte des jours fériés. Vous affecterez ensuite les dirigeants.'
                    : 'Créez la semaine type en un clic : répétitions du samedi (14 h 00 – 15 h 30) et du dimanche après le culte (13 h 00 – 15 h 00).'
                  : 'Le planning de cette semaine n\'est pas encore organisé.'}
              </p>
              {organise && (
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <button onClick={() => generer(1)} className="btn-primary"><CalendarPlus size={16} /> Créer cette semaine</button>
                  <button onClick={() => generer(4)} className="btn-secondary">Créer 4 semaines</button>
                </div>
              )}
            </div>
          ) : (
            JOURS.map((nomJour, i) => {
              const date = ajouterJours(lundi, i);
              const jour = isoJour(date);
              const liste = parJour[jour] || [];
              const estAujourdhui = jour === isoJour();
              const ferie = ferieDu(jour);
              return (
                <div key={nomJour} className={`group/jour flex gap-4 sm:gap-6 px-4 sm:px-6 py-5 border-b border-navy-700/50 last:border-b-0 ${estAujourdhui ? 'bg-coral-500/[0.04]' : ''}`}>
                  <div className="w-14 shrink-0 text-center pt-1">
                    <p className={`text-[11px] font-semibold uppercase tracking-wider ${estAujourdhui ? 'text-coral-300' : 'text-cream-400'}`}>{nomJour.slice(0, 3)}</p>
                    <p className={`font-display text-2xl font-semibold ${estAujourdhui ? 'text-coral-300' : liste.length ? 'text-cream-50' : 'text-navy-500'}`}>{date.getDate()}</p>
                  </div>
                  <div className="flex-1 min-w-0 space-y-3">
                    {ferie && <p className="text-xs text-sky-300 flex items-center gap-1.5"><Flag size={12} /> Jour férié : {ferie}</p>}
                    {liste.length === 0 && (
                      <div className="flex items-center gap-3 pt-3">
                        <p className="text-sm text-navy-500">Pas de séance</p>
                        {organise && (
                          <button onClick={() => nouvelleSeance(jour)} className="btn-ghost btn-sm opacity-60 group-hover/jour:opacity-100">
                            <CalendarPlus size={13} /> Programmer
                          </button>
                        )}
                      </div>
                    )}
                    {liste.map((s) => (
                      <SeanceCarte
                        key={s._id} s={s} moi={moi} user={user}
                        organise={organisePlanning(user, s.section)} dirigeant={dirigeant} dirigeants={dirigeants}
                        onAffecter={(id) => affecter(s, id)}
                        onConfirmer={() => action(planningService.confirmer(s._id), 'Merci ! L\'organisateur sait que vous serez là')}
                        onDesister={() => { setMotif(''); setDesistement(s); }}
                        onVolontaire={() => action(planningService.volontaire(s._id), s.volontaires?.some((v) => v._id === moi) ? 'Disponibilité retirée' : 'L\'organisateur sait que vous êtes disponible')}
                        onModifier={() => ouvrirEdition(s, organisePlanning(user, s.section))}
                        onSupprimer={() => { if (confirm('Supprimer cette séance du planning ?')) action(planningService.remove(s._id), 'Séance supprimée'); }}
                      />
                    ))}
                    {liste.length > 0 && organise && (
                      <button onClick={() => nouvelleSeance(jour)} className="btn-ghost btn-sm opacity-0 group-hover/jour:opacity-100 -ml-3">
                        <CalendarPlus size={13} /> Autre séance ce jour
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Colonne latérale */}
        <div className="space-y-6">
          <div className="card">
            <h2 className="section-title mb-1">Dirigeants</h2>
            <p className="text-xs text-cream-400 mb-4">Séances confiées cette semaine</p>
            {dirigeants.length === 0 ? (
              <p className="text-sm text-cream-400">Aucun compte dirigeant. L'administrateur peut en créer depuis la page Utilisateurs.</p>
            ) : (
              <ul className="space-y-2">
                {dirigeants.map((d) => (
                  <li key={d._id} className="flex items-center gap-3">
                    <div className="avatar w-8 h-8 text-sm">{initiale(d.nom)}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-cream-50 truncate">
                        {d.nom}{d._id === moi && <span className="text-cream-400 font-normal"> (vous)</span>}
                      </p>
                      <p className="text-xs text-cream-400 truncate">
                        {d.role === 'responsable' ? 'Dirigeant responsable'
                          : (d.delegations || []).includes('planning-instru') ? 'Planning instrumental'
                            : d.telephone ? <a href={`tel:${d.telephone}`} className="hover:text-coral-300">{d.telephone}</a> : 'Dirigeant'}
                      </p>
                    </div>
                    <span className={charge[d._id] ? 'tag-coral' : 'tag-muted'}>{charge[d._id] || 0}</span>
                  </li>
                ))}
              </ul>
            )}
            {peut(user, 'equipe.gerer') && <Link to="/equipe" className="btn-secondary btn-sm w-full justify-center mt-5"><UserCog size={14} /> Suivi de l'équipe</Link>}
            {!organise && dirigeant && <Link to="/salon" className="btn-secondary btn-sm w-full justify-center mt-5">Ouvrir le salon des dirigeants</Link>}
          </div>

          <div className="card">
            <h2 className="section-title mb-4">Semaine type · {LIBELLE_CHORALE[chorale].toLowerCase()}</h2>
            <dl className="space-y-3 text-sm">
              {SEMAINE_TYPE[chorale].map(([j, t]) => (
                <div key={j} className="flex gap-3">
                  <dt className="w-20 shrink-0 font-semibold text-cream-100">{j}</dt>
                  <dd className="text-cream-400">{t}</dd>
                </div>
              ))}
            </dl>
            <p className="hint mt-3">Tout autre jour peut être programmé. Les jours fériés ont un culte, le matin s'il tombe un jour de culte.</p>
            {organise && seances?.length > 0 && (
              <button onClick={() => generer(4)} className="btn-ghost btn-sm mt-4 -ml-3">Préparer les 4 semaines suivantes</button>
            )}
          </div>

          <div className="card">
            <h2 className="section-title mb-3">Qui fait quoi</h2>
            <ul className="space-y-2.5 text-sm text-cream-300">
              <li className="flex gap-2"><UserCog size={15} className="text-gold-300 shrink-0 mt-0.5" /> Le dirigeant responsable organise le planning ; il peut confier celui de la chorale instrumentale à un dirigeant.</li>
              <li className="flex gap-2"><Users size={15} className="text-sky-300 shrink-0 mt-0.5" /> Une séance peut avoir plusieurs dirigeants ; chacun confirme ou signale qu'il n'est pas disponible.</li>
              <li className="flex gap-2"><ListChecks size={15} className="text-sage-300 shrink-0 mt-0.5" /> Le dirigeant de la séance peut désigner un membre pour la liste de présence et un autre pour publier les cantiques.</li>
              <li className="flex gap-2"><Hand size={15} className="text-coral-300 shrink-0 mt-0.5" /> Les autres dirigeants se proposent pour remplacer ; l'organisateur désigne.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Modifier une séance */}
      {edition && (
        <Modal title={edition.complet ? 'Modifier la séance' : 'Préparer ma séance'} onClose={() => setEdition(null)} size="max-w-xl">
          <form onSubmit={enregistrerEdition} className="p-6 space-y-5">
            <p className="text-sm text-cream-400 capitalize">{edition.type} · {formatDate(edition.date)} · {LIBELLE_CHORALE[edition.section] || 'Les deux chorales'}</p>
            {edition.complet && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="label">Intitulé</label>
                    <input className="input" value={edition.titre} onChange={(e) => setEdition({ ...edition, titre: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Heure</label>
                    <input className="input" placeholder="15:00, Matin…" value={edition.heure} onChange={(e) => setEdition({ ...edition, heure: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="label">Date</label>
                  <input type="date" className="input" value={edition.date} onChange={(e) => setEdition({ ...edition, date: e.target.value })} />
                </div>
                <ChoixDirigeants
                  dirigeants={dirigeants} moi={moi}
                  principal={edition.dirigeant} autres={edition.codirigeants}
                  onChange={(principal, autres) => setEdition({ ...edition, dirigeant: principal, codirigeants: autres })}
                />
                {edition.type === 'Répétition' && (
                  <label className="flex items-center gap-3 surface p-3 cursor-pointer">
                    <input type="checkbox" checked={!!edition.apprenants} onChange={(e) => setEdition({ ...edition, apprenants: e.target.checked })} />
                    <span className="text-sm text-cream-100">Les apprenants sont appelés à cette répétition <span className="text-cream-400">(sinon ils ne figurent pas sur la liste de présence)</span></span>
                  </label>
                )}
                {edition.type === 'Culte' && edition.section === 'Voix' && (
                  <label className="flex items-center gap-3 surface p-3 cursor-pointer">
                    <input type="checkbox" checked={edition.instrumentalePreste} onChange={(e) => setEdition({ ...edition, instrumentalePreste: e.target.checked })} />
                    <span className="text-sm text-cream-100">La chorale instrumentale preste aussi</span>
                  </label>
                )}
              </>
            )}
            <Designations edition={edition} setEdition={setEdition} membres={membres} />
            <div>
              <label className="label">Cantiques prévus ({edition.chants.length})</label>
              <div className="max-h-44 overflow-y-auto surface p-2 space-y-0.5">
                {chants.length === 0 && <p className="text-sm text-cream-400 p-2">Le répertoire est vide.</p>}
                {chants.map((c) => (
                  <label key={c._id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-navy-750 cursor-pointer">
                    <input type="checkbox" checked={edition.chants.includes(c._id)}
                      onChange={() => setEdition({ ...edition, chants: edition.chants.includes(c._id) ? edition.chants.filter((x) => x !== c._id) : [...edition.chants, c._id] })} />
                    <span className="text-sm text-cream-100">{c.numero && <span className="text-cream-400">n° {c.numero} · </span>}{c.titre}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Notes</label>
              <textarea className="input" rows="2" value={edition.notes} onChange={(e) => setEdition({ ...edition, notes: e.target.value })} />
            </div>
            {edition.complet && (
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={edition.statut === 'Annulée'} onChange={(e) => setEdition({ ...edition, statut: e.target.checked ? 'Annulée' : 'Rétablie' })} />
                <span className="text-sm text-cream-200">Séance annulée</span>
              </label>
            )}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setEdition(null)} className="btn-secondary flex-1 justify-center">Annuler</button>
              <button type="submit" className="btn-primary flex-1 justify-center">Enregistrer</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Signaler une indisponibilité */}
      {desistement && (
        <Modal title="Je ne suis pas disponible" onClose={() => setDesistement(null)}>
          <form onSubmit={confirmerDesistement} className="p-6 space-y-5">
            <div className="callout-coral">
              <UserX size={18} className="text-coral-300 shrink-0 mt-0.5" />
              <p>
                Vous ne pourrez pas diriger la <strong className="text-cream-50">{(desistement.titre || desistement.type).toLowerCase()}</strong> du {formatDate(desistement.date)}.
                {dirigeantsDe(desistement).length > 1
                  ? ' Les autres dirigeants de la séance continuent ; l\'organisateur est prévenu.'
                  : ' L\'organisateur et les autres dirigeants seront prévenus ; un remplaçant sera désigné.'}
              </p>
            </div>
            <div>
              <label className="label">Motif (facultatif)</label>
              <input className="input" placeholder="Ex. voyage, maladie, obligation professionnelle" value={motif} onChange={(e) => setMotif(e.target.value)} />
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setDesistement(null)} className="btn-secondary flex-1 justify-center">Annuler</button>
              <button type="submit" className="btn-primary flex-1 justify-center">Prévenir</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Nouvelle séance, n'importe quel jour */}
      {nouvelle && (
        <Modal title="Ajouter une séance" onClose={() => setNouvelle(null)} size="max-w-xl">
          <form onSubmit={creer} className="p-6 space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Date *</label>
                <input type="date" className="input" value={nouvelle.date} onChange={(e) => setNouvelle({ ...nouvelle, date: e.target.value })} required />
                {ferieDu(nouvelle.date) && <p className="hint text-sky-300">Jour férié : {ferieDu(nouvelle.date)}</p>}
              </div>
              <div>
                <label className="label">Type *</label>
                <select className="input" value={nouvelle.type} onChange={(e) => setNouvelle({ ...nouvelle, type: e.target.value })}>
                  <option>Répétition</option>
                  <option>Culte</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Heure</label>
                <input className="input" value={nouvelle.heure} onChange={(e) => setNouvelle({ ...nouvelle, heure: e.target.value })} placeholder="17:00, Matin…" />
              </div>
              <div>
                <label className="label">Chorale</label>
                <select className="input" value={nouvelle.section} onChange={(e) => setNouvelle({ ...nouvelle, section: e.target.value })}>
                  {['Voix', 'Instrumentale'].filter((c) => organisePlanning(user, c)).map((c) => <option key={c} value={c}>{LIBELLE_CHORALE[c]}</option>)}
                  {peut(user, 'planning.organiser') && <option value="Toute la chorale">Les deux chorales</option>}
                </select>
              </div>
            </div>
            <div>
              <label className="label">Intitulé</label>
              <input className="input" value={nouvelle.titre} onChange={(e) => setNouvelle({ ...nouvelle, titre: e.target.value })} placeholder="Ex. Répétition spéciale de Noël" />
            </div>
            <ChoixDirigeants
              dirigeants={dirigeants} moi={moi} plusTard
              principal={nouvelle.dirigeant} autres={nouvelle.codirigeants}
              onChange={(principal, autres) => setNouvelle({ ...nouvelle, dirigeant: principal, codirigeants: autres })}
            />
            {nouvelle.type === 'Répétition' && (
                  <label className="flex items-center gap-3 surface p-3 cursor-pointer">
                    <input type="checkbox" checked={!!nouvelle.apprenants} onChange={(e) => setNouvelle({ ...nouvelle, apprenants: e.target.checked })} />
                    <span className="text-sm text-cream-100">Les apprenants sont appelés à cette répétition <span className="text-cream-400">(sinon ils ne figurent pas sur la liste de présence)</span></span>
                  </label>
                )}
            <div className="flex gap-3">
              <button type="button" onClick={() => setNouvelle(null)} className="btn-secondary flex-1 justify-center">Annuler</button>
              <button type="submit" className="btn-primary flex-1 justify-center">Ajouter</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

/** Dirigeant principal et autres dirigeants de la séance (autant que nécessaire) */
function ChoixDirigeants({ dirigeants, moi, principal, autres, onChange, plusTard }) {
  const basculer = (id) => onChange(principal, autres.includes(id) ? autres.filter((x) => x !== id) : [...autres, id]);
  return (
    <div className="space-y-3">
      <div>
        <label className="label">Dirigeant principal</label>
        <select className="input" value={principal} onChange={(e) => onChange(e.target.value, autres.filter((x) => x !== e.target.value))}>
          <option value="">{plusTard ? '— À affecter plus tard —' : '— À affecter —'}</option>
          {dirigeants.map((d) => <option key={d._id} value={d._id}>{d.nom}{d._id === moi ? ' (vous)' : ''}</option>)}
        </select>
      </div>
      {principal && (
        <div>
          <label className="label">Autres dirigeants de la séance ({autres.length})</label>
          <div className="flex flex-wrap gap-1.5">
            {dirigeants.filter((d) => d._id !== principal).map((d) => (
              <button type="button" key={d._id} onClick={() => basculer(d._id)}
                className={autres.includes(d._id) ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}>
                {autres.includes(d._id) && <Check size={12} />} {d.nom}{d._id === moi ? ' (vous)' : ''}
              </button>
            ))}
          </div>
          <p className="hint">Plusieurs dirigeants peuvent conduire une même séance ; chacun est prévenu et confirme.</p>
        </div>
      )}
    </div>
  );
}

/** Qui fait la liste de présence et qui publie les cantiques (organisateur ou dirigeant de la séance) */
function Designations({ edition, setEdition, membres }) {
  const instru = edition.section === 'Instrumentale';
  const option = (u) => (
    <option key={u._id} value={u._id}>
      {nomMembre(u)}{u.choristeId?.instrument && instru ? ` · ${u.choristeId.instrument}` : u.choristeId?.pupitre && !instru ? ` · ${u.choristeId.pupitre}` : ''}{u.role === 'partitions' ? ' (partitions)' : ''}
    </option>
  );
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label className="label">Liste de présence faite par</label>
        <select className="input" value={edition.pointeur} onChange={(e) => setEdition({ ...edition, pointeur: e.target.value })}>
          <option value="">Les dirigeants de la séance</option>
          {membres.map(option)}
        </select>
      </div>
      <div>
        <label className="label">{instru ? 'Cantiques joués publiés par' : 'Cantiques chantés publiés par'}</label>
        <select className="input" value={edition.publieur} onChange={(e) => setEdition({ ...edition, publieur: e.target.value })}>
          <option value="">Les dirigeants et le gestionnaire des partitions</option>
          {membres.map(option)}
        </select>
      </div>
    </div>
  );
}

function SeanceCarte({ s, moi, user, organise, dirigeant, dirigeants, onAffecter, onConfirmer, onDesister, onVolontaire, onModifier, onSupprimer }) {
  const estMoi = s.dirigeant?._id === moi;
  const monCo = (s.codirigeants || []).find((c) => c.user?._id === moi);
  const jeDirige = estMoi || !!monCo;
  const annulee = s.statut === 'Annulée';
  const remplacant = s.statut === 'Remplaçant à désigner';
  const enAttente = s.statut === 'En attente de réponse';
  const libre = A_REMPLACER.includes(s.statut);
  const volontaires = s.volontaires || [];
  const jeMePropose = volontaires.some((v) => v._id === moi);
  const peutSeProposer = dirigeant && libre && !annulee && s.dirigeantInitial?._id !== moi;
  const date = String(s.date).slice(0, 10);
  const pointeurMoi = s.pointeur?._id === moi;
  const pointe = !annulee && (pointeurMoi || sectionsPointage(user).includes(s.section === 'Instrumentale' ? 'Instrumentale' : 'Voix'));
  const instru = s.section === 'Instrumentale';
  const cr = s.compteRendu;
  const tous = dirigeantsDe(s);

  // Volontaires en tête de la liste d'affectation
  const options = [...dirigeants].sort((a, b) =>
    Number(volontaires.some((v) => v._id === b._id)) - Number(volontaires.some((v) => v._id === a._id)));

  const dirigeantsCr = [...(cr?.dirigeants || []).map((d) => d.nom), ...(cr?.dirigeantsExternes || [])];

  return (
    <div className={`surface p-4 ${remplacant ? 'border-rose-400/40' : ''} ${annulee ? 'opacity-50' : ''} ${jeDirige ? 'ring-1 ring-coral-500/40' : ''}`}>
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <div className="flex-1 min-w-[180px]">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className={typeTag[s.type]}>{s.type}</span>
            {s.section === 'Toute la chorale' && <span className="tag-muted"><Users size={11} /> Les deux chorales</span>}
            {instru && <span className="tag-sky"><Guitar size={11} /> Instrumentale</span>}
            {s.instrumentalePreste && <span className="tag-sky"><Guitar size={11} /> Avec l'instrumentale</span>}
            {s.type === 'Répétition' && s.apprenants && <span className="tag-gold"><GraduationCap size={11} /> Avec les apprenants</span>}
            {s.ferie && <span className="tag-gold"><Flag size={11} /> Férié</span>}
          </div>
          <p className={`font-semibold text-cream-50 ${annulee ? 'line-through' : ''}`}>{s.titre || s.type}</p>
          <p className="text-sm text-cream-400 flex items-center gap-1.5 mt-0.5">
            <Clock size={13} /> {s.heure || 'Horaire à préciser'}
            {s.chants?.length > 0 && <span className="text-navy-400"> · {s.chants.length} cantique{s.chants.length > 1 ? 's' : ''}</span>}
          </p>
        </div>
        <span className={statutTag[s.statut]}>{s.statut}</span>
      </div>

      {/* Après la séance : cantiques chantés ou joués publiés */}
      {cr?.publieLe && (
        <Link to={`/cantiques-chantes?chorale=${instru ? 'Instrumentale' : 'Voix'}`} className="mt-3 flex items-start gap-2 rounded-lg bg-gold-400/10 border border-gold-400/25 px-3 py-2 text-xs text-cream-200 hover:border-gold-400/50 transition-colors">
          <ListMusic size={14} className="text-gold-300 shrink-0 mt-0.5" />
          <span className="min-w-0">
            <strong className="text-cream-50">{instru ? 'Joué :' : 'Chanté :'}</strong>{' '}
            {(cr.morceaux || []).map((m) => m.chant?.titre || m.titre).filter(Boolean).join(' · ')}
            {dirigeantsCr.length > 0 && <span className="text-cream-400"> — dirigé par {dirigeantsCr.join(', ')}</span>}
          </span>
        </Link>
      )}

      {/* Dirigeants */}
      <div className="mt-3 pt-3 border-t border-navy-700/50 space-y-3">
        <div className="flex flex-wrap items-start gap-3">
          {tous.length ? (
            <ul className="space-y-1.5 min-w-0">
              {tous.map(({ user: d, reponse, principal }) => (
                <li key={d._id} className="flex items-center gap-2 min-w-0">
                  <div className="avatar w-7 h-7 text-xs">{initiale(d.nom)}</div>
                  <span className="text-sm text-cream-100">
                    {principal ? (enAttente ? 'Confiée à' : 'Dirigée par') : 'Avec'}{' '}
                    <strong className="text-cream-50">{d._id === moi ? 'vous' : d.nom}</strong>
                    {reponse === 'En attente' && d._id !== moi && <span className="text-cream-400"> · attend sa réponse</span>}
                    {reponse === 'Disponible' && !principal && <span className="text-sage-300"> · disponible</span>}
                  </span>
                  {d._id !== moi && !annulee && !cr?.publieLe && (
                    <Link to={`/messages/${d._id}?seance=${s._id}`} className="text-xs text-coral-300 hover:text-coral-200 inline-flex items-center gap-1 ml-1" title={`Écrire en privé à ${d.nom} à propos de cette séance`}>
                      <Mail size={12} /> Écrire
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-sm text-cream-400">
              {remplacant
                ? <>{s.dirigeantInitial?.nom || 'Le dirigeant prévu'} n'est pas disponible{s.motifIndisponibilite && <> : <em>{s.motifIndisponibilite}</em></>}</>
                : 'Aucun dirigeant affecté'}
            </span>
          )}

          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
            {/* Le dirigeant affecté répond */}
            {!annulee && ((estMoi && enAttente) || monCo?.reponse === 'En attente') && (
              <>
                <button onClick={onConfirmer} className="btn-primary btn-sm"><Check size={14} /> Je suis disponible</button>
                <button onClick={onDesister} className="btn-secondary btn-sm"><UserX size={14} /> Je ne suis pas disponible</button>
              </>
            )}
            {!annulee && ((estMoi && s.statut === 'Confirmée') || monCo?.reponse === 'Disponible') && (
              <button onClick={onDesister} className="btn-ghost btn-sm"><UserX size={14} /> Je ne suis plus disponible</button>
            )}
            {/* Les autres dirigeants se proposent */}
            {peutSeProposer && !organise && (
              <button onClick={onVolontaire} className={jeMePropose ? 'btn-secondary btn-sm' : 'btn-primary btn-sm'}>
                <Hand size={14} /> {jeMePropose ? 'Retirer ma proposition' : 'Je peux remplacer'}
              </button>
            )}
            {/* L'organisateur affecte le dirigeant principal (les autres : bouton Modifier) */}
            {organise && !annulee && (
              <select
                aria-label="Affecter un dirigeant"
                className="input py-1.5 text-sm w-auto max-w-[210px]"
                value={s.dirigeant?._id || ''}
                onChange={(e) => onAffecter(e.target.value)}
              >
                <option value="">{s.dirigeant ? 'Retirer l\'affectation' : 'Affecter…'}</option>
                {options.map((d) => (
                  <option key={d._id} value={d._id} disabled={d._id === s.dirigeantInitial?._id}>
                    {volontaires.some((v) => v._id === d._id) ? '✋ ' : ''}{d.nom}{d._id === moi ? ' (vous)' : ''}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {volontaires.length > 0 && libre && (
          <p className="text-xs text-sage-300 flex items-center gap-1.5">
            <Hand size={12} /> Disponible{volontaires.length > 1 ? 's' : ''} pour remplacer : {volontaires.map((v) => (v._id === moi ? 'vous' : v.nom)).join(', ')}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {s.pointeur && (
            <span className={`text-xs flex items-center gap-1.5 ${pointeurMoi ? 'text-coral-300' : 'text-cream-400'}`}>
              <ListChecks size={12} /> Présences : {pointeurMoi ? 'vous' : s.pointeur.nom}
            </span>
          )}
          {s.publieur && (
            <span className={`text-xs flex items-center gap-1.5 ${s.publieur._id === moi ? 'text-coral-300' : 'text-cream-400'}`}>
              <ListMusic size={12} /> {instru ? 'Cantiques joués' : 'Cantiques chantés'} : {s.publieur._id === moi ? 'vous' : s.publieur.nom}
            </span>
          )}
          <div className="flex items-center gap-1 ml-auto">
            {pointe && (
              <Link to={`/presences/nouveau?date=${date}&type=${encodeURIComponent(s.type)}&seance=${s._id}`} className="icon-btn" title="Faire la liste de présence"><ClipboardCheck size={16} /></Link>
            )}
            {(jeDirige || organise) && peut(user, 'demandes.creer') && !annulee && (
              <Link to={`/partitions?nouveau=1&seance=${s._id}&date=${date}&chorale=${instru ? 'Instrumentale' : 'Voix'}`} className="icon-btn" title="Demander les partitions"><FileMusic size={16} /></Link>
            )}
            {(organise || (jeDirige && !annulee)) && (
              <button onClick={onModifier} className="icon-btn" title={organise ? 'Modifier' : 'Préparer (cantiques, présences, publication)'}><Pencil size={16} /></button>
            )}
            {organise && <button onClick={onSupprimer} className="icon-btn-danger" title="Supprimer"><Trash2 size={16} /></button>}
          </div>
        </div>
      </div>
      {s.notes && <p className="mt-2 text-xs text-cream-400 italic">{s.notes}</p>}
    </div>
  );
}
