/**
 * Rôles et autorisations de Chorus App.
 *
 * Copie de backend/src/config/permissions.js (la référence, appliquée par le serveur).
 * L'interface s'en sert seulement pour afficher ou masquer les actions : modifiez les deux ensemble.
 *
 * Rôles
 *  - admin       : administrateur de la plateforme. Il a tous les droits.
 *  - responsable : dirigeant responsable. Il dirige comme les autres dirigeants,
 *                  organise la semaine, affecte les dirigeants aux séances
 *                  et confie la liste de présence à qui il veut.
 *  - dirigeant   : dirige les répétitions et les cultes qui lui sont confiés,
 *                  donne et corrige les devoirs, gère le répertoire.
 *  - chef        : ancien nom de « dirigeant », conservé pour les comptes existants.
 *  - partitions  : gestionnaire des partitions d'une chorale (voix, instrumentale ou les deux,
 *                  champ « chorales » du compte). Prépare et classe les partitions
 *                  à la demande des dirigeants. C'est aussi un choriste.
 *  - choriste    : membre de la chorale.
 *
 * Délégations (confiées par le dirigeant responsable)
 *  - presences         : liste de présence de la chorale voix (un choriste, un gestionnaire) ;
 *  - presences-instru  : liste de présence de la chorale instrumentale (un instrumentiste) ;
 *  - planning-instru   : un dirigeant organise le planning de la chorale instrumentale.
 * Pour une séance donnée, l'organisateur ou le dirigeant affecté peut aussi désigner
 * le pointeur (liste de présence) et le publieur (cantiques chantés ou joués).
 *
 * Messagerie (tous les membres)
 *  - discussion publique de la chorale ;
 *  - messages privés : un choriste écrit au dirigeant responsable et au dirigeant
 *    programmé pour une répétition ou un culte proche ; les dirigeants écrivent à tous.
 */

export const ROLES = ['admin', 'responsable', 'dirigeant', 'chef', 'partitions', 'choriste'];
export const DELEGATIONS = ['presences', 'presences-instru', 'planning-instru'];
export const SECTIONS = ['Voix', 'Instrumentale'];

/** Rôles qui dirigent la chorale (le responsable est aussi un dirigeant) */
export const ROLES_DIRIGEANTS = ['responsable', 'dirigeant', 'chef'];

const DIRIGEANTS = ['responsable', 'dirigeant'];
// « @x » : accordé aussi à qui a reçu la délégation x
const DELEGUE_PRESENCES = ['@presences', '@presences-instru'];

/**
 * Qui peut faire quoi. L'administrateur a toutes les autorisations ;
 * il n'apparaît donc pas dans les listes ci-dessous.
 */
export const PERMISSIONS = {
  // Plateforme
  'utilisateurs.gerer': [],                          // comptes, rôles, mots de passe
  // Collectes d'entraide (à la demande des dirigeants, pour un choriste dans le besoin)
  'collectes.voir': ['responsable', 'dirigeant', 'partitions', 'choriste'],
  'collectes.ouvrir': DIRIGEANTS,
  'collectes.gerer': ['responsable'],                // enregistrer les dons, clôturer
  'notifications.envoyer': ['responsable'],

  // Direction de la chorale
  'equipe.gerer': ['responsable'],                   // délégations, suivi des dirigeants
  'planning.organiser': ['responsable'],             // créer la semaine, affecter les dirigeants
  'planning.instru': ['@planning-instru'],           // planning de la chorale instrumentale (dirigeant délégué)
  'planning.repondre': DIRIGEANTS,                   // confirmer ou décliner une affectation
  'salon.acceder': DIRIGEANTS,
  'statistiques.voir': DIRIGEANTS,

  // Membres et présences
  'choristes.voir': [...DIRIGEANTS, ...DELEGUE_PRESENCES],
  'choristes.gerer': DIRIGEANTS,
  'choristes.supprimer': ['responsable'],
  'presences.pointer': [...DIRIGEANTS, ...DELEGUE_PRESENCES],
  'presences.voir': [...DIRIGEANTS, ...DELEGUE_PRESENCES],
  'presences.supprimer': ['responsable'],

  // Musique
  'repertoire.gerer': DIRIGEANTS,                    // créer et modifier les cantiques
  'repertoire.supprimer': ['responsable'],
  'partitions.gerer': [...DIRIGEANTS, 'partitions'], // déposer, classer les partitions
  'recueils.gerer': ['responsable', 'partitions'],   // liste des recueils et classeurs
  'audio.gerer': DIRIGEANTS,
  'devoirs.donner': DIRIGEANTS,                      // donner et corriger les devoirs
  'evenements.gerer': DIRIGEANTS,

  // Demandes de partitions
  'demandes.creer': DIRIGEANTS,
  'demandes.traiter': ['partitions'],

  // Après la séance : cantiques chantés et dirigeant qui a conduit
  'seances.publier': [...DIRIGEANTS, 'partitions'],

  // Discussion publique de la chorale : retirer les messages des autres
  'chorale.moderer': ['responsable'],
  'chorale.annoncer': DIRIGEANTS
};

export const normaliserRole = (role) => (role === 'chef' ? 'dirigeant' : role);

/** Dirige la chorale : responsable, dirigeant, ou administrateur qui dirige aussi */
export const estDirigeant = (user) =>
  ROLES_DIRIGEANTS.includes(user?.role) || (user?.role === 'admin' && !!user?.aussiDirigeant);

/** Filtre MongoDB des comptes qui dirigent (même règle que estDirigeant) */
export const FILTRE_DIRIGEANTS = { $or: [{ role: { $in: ROLES_DIRIGEANTS } }, { role: 'admin', aussiDirigeant: true }] };

/** L'utilisateur a-t-il l'autorisation demandée ? */
export function peut(user, permission) {
  if (!user || user.actif === false) return false;
  const role = normaliserRole(user.role);
  if (role === 'admin') return true;
  const autorises = PERMISSIONS[permission];
  if (!autorises) return false;
  if (autorises.includes(role)) return true;
  const delegations = user.delegations || [];
  return autorises.some((a) => a.startsWith('@') && delegations.includes(a.slice(1)));
}

/* ------------------------------------------------------------------ */
/* Chorales : voix et instrumentale                                      */
/* ------------------------------------------------------------------ */

const sectionsFiche = (user) => user?.ficheSections
  || (user?.choristeId && typeof user.choristeId === 'object' ? user.choristeId.sections : null) || [];

/**
 * Chorales qui concernent un membre (planning, événements, discussions) :
 * toutes pour la direction ; sinon celles de sa fiche, celles qu'il gère ou pointe.
 * Un compte sans fiche voit les deux chorales.
 */
export function choralesDe(user) {
  if (!user) return [];
  if (normaliserRole(user.role) === 'admin' || estDirigeant(user)) return [...SECTIONS];
  const s = new Set(sectionsFiche(user));
  if (user.role === 'partitions') choralesGerees(user).forEach((x) => s.add(x));
  const d = user.delegations || [];
  if (d.includes('presences')) s.add('Voix');
  if (d.includes('presences-instru')) s.add('Instrumentale');
  return s.size ? SECTIONS.filter((x) => s.has(x)) : [...SECTIONS];
}

/** Chorales dont le gestionnaire des partitions s'occupe (voix par défaut) */
export const choralesGerees = (user) => (user?.chorales?.length ? SECTIONS.filter((x) => user.chorales.includes(x)) : ['Voix']);

/** Une séance ou un événement « Toute la chorale » concerne tout le monde */
export const concerneSection = (chorales, section) => !section || section === 'Toute la chorale' || chorales.includes(section);

/** Chorales dont l'utilisateur peut faire la liste de présence */
export function sectionsPointage(user) {
  if (normaliserRole(user?.role) === 'admin' || estDirigeant(user)) return [...SECTIONS];
  const d = user?.delegations || [];
  return SECTIONS.filter((x) => (x === 'Voix' ? d.includes('presences') : d.includes('presences-instru')));
}

/** Chorales dont l'utilisateur classe les partitions */
export function sectionsPartitions(user) {
  if (normaliserRole(user?.role) === 'admin' || estDirigeant(user)) return [...SECTIONS];
  return user?.role === 'partitions' ? choralesGerees(user) : [];
}

/** Peut organiser le planning de cette chorale (responsable, ou dirigeant délégué pour l'instrumentale) */
export function organisePlanning(user, section) {
  if (peut(user, 'planning.organiser')) return true;
  return section === 'Instrumentale' && estDirigeant(user) && (user.delegations || []).includes('planning-instru');
}
