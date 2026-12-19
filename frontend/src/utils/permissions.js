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
 *  - partitions  : gestionnaire des partitions. Prépare et classe les partitions
 *                  à la demande des dirigeants. C'est aussi un choriste.
 *  - choriste    : membre de la chorale.
 *
 * Délégation
 *  - presences   : le responsable (ou l'administrateur) peut charger un choriste
 *                  ou le gestionnaire des partitions de faire la liste de présence.
 *
 * Messagerie (tous les membres)
 *  - discussion publique de la chorale ;
 *  - messages privés : un choriste écrit au dirigeant responsable et au dirigeant
 *    programmé pour une répétition ou un culte proche ; les dirigeants écrivent à tous.
 */

export const ROLES = ['admin', 'responsable', 'dirigeant', 'chef', 'partitions', 'choriste'];
export const DELEGATIONS = ['presences'];

/** Rôles qui dirigent la chorale (le responsable est aussi un dirigeant) */
export const ROLES_DIRIGEANTS = ['responsable', 'dirigeant', 'chef'];

const DIRIGEANTS = ['responsable', 'dirigeant'];
const DELEGUE_PRESENCES = '@presences';

/**
 * Qui peut faire quoi. L'administrateur a toutes les autorisations ;
 * il n'apparaît donc pas dans les listes ci-dessous.
 */
export const PERMISSIONS = {
  // Plateforme
  'utilisateurs.gerer': [],                          // comptes, rôles, mots de passe
  'cotisations.gerer': [],
  'cotisations.voir': ['responsable'],
  'notifications.envoyer': ['responsable'],

  // Direction de la chorale
  'equipe.gerer': ['responsable'],                   // délégations, suivi des dirigeants
  'planning.organiser': ['responsable'],             // créer la semaine, affecter les dirigeants
  'planning.repondre': DIRIGEANTS,                   // confirmer ou décliner une affectation
  'salon.acceder': DIRIGEANTS,
  'statistiques.voir': DIRIGEANTS,

  // Membres et présences
  'choristes.voir': [...DIRIGEANTS, DELEGUE_PRESENCES],
  'choristes.gerer': DIRIGEANTS,
  'choristes.supprimer': ['responsable'],
  'presences.pointer': [...DIRIGEANTS, DELEGUE_PRESENCES],
  'presences.voir': [...DIRIGEANTS, DELEGUE_PRESENCES],
  'presences.supprimer': ['responsable'],

  // Musique
  'repertoire.gerer': DIRIGEANTS,                    // créer et modifier les cantiques
  'repertoire.supprimer': ['responsable'],
  'partitions.gerer': [...DIRIGEANTS, 'partitions'], // déposer, classer les partitions
  'recueils.gerer': ['responsable', 'partitions'],   // liste des recueils et classeurs
  'audio.gerer': DIRIGEANTS,
  'devoirs.donner': DIRIGEANTS,                      // donner et corriger les devoirs
  'programmes.gerer': DIRIGEANTS,
  'evenements.gerer': DIRIGEANTS,

  // Demandes de partitions
  'demandes.creer': DIRIGEANTS,
  'demandes.traiter': ['partitions'],

  // Après la séance : cantiques chantés et dirigeant qui a conduit
  'seances.publier': ['responsable', 'partitions'],

  // Discussion publique de la chorale : retirer les messages des autres
  'chorale.moderer': ['responsable']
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
  return autorises.includes(DELEGUE_PRESENCES) && (user.delegations || []).includes('presences');
}
