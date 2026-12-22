// Rôles de l'application : les droits détaillés sont dans ./permissions.js
// (copie de backend/src/config/permissions.js)
import { peut, estDirigeant, normaliserRole } from './permissions';

export { peut, estDirigeant };

export const ROLE_LABELS = {
  admin: 'Administrateur',
  responsable: 'Dirigeant responsable',
  dirigeant: 'Dirigeant',
  chef: 'Dirigeant',
  partitions: 'Gestionnaire des partitions',
  choriste: 'Choriste'
};

export const ROLES_ASSIGNABLES = ['choriste', 'partitions', 'dirigeant', 'responsable', 'admin'];

/** Ce que chaque rôle peut faire, en clair (page Utilisateurs) */
export const ROLE_DESCRIPTIONS = {
  admin: 'Gère la plateforme : comptes et rôles. Tous les droits.',
  responsable: 'Organise le planning des deux chorales, affecte les dirigeants et confie les listes de présence. Peut confier le planning instrumental à un dirigeant.',
  dirigeant: 'Dirige les séances qui lui sont confiées, publie les cantiques chantés ou joués, gère le répertoire, donne et corrige les devoirs, ouvre les collectes.',
  partitions: 'Prépare et classe les partitions de sa chorale (voix ou instrumentale), publie les cantiques chantés ou joués. Rend ses devoirs comme choriste.',
  choriste: 'Consulte le planning et le répertoire, rend ses devoirs.'
};

export const roleTag = {
  admin: 'tag-coral',
  responsable: 'tag-gold',
  dirigeant: 'tag-sky',
  chef: 'tag-sky',
  partitions: 'tag-sage',
  choriste: 'tag-muted'
};

export const isAdmin = (u) => u?.role === 'admin';
export const isResponsable = (u) => u?.role === 'responsable';
/** Admin, responsable ou dirigeant : la « direction » de la chorale */
export const isDirection = (u) => u?.role === 'admin' || estDirigeant(u);
export const isPartitions = (u) => u?.role === 'partitions';
export const isChoriste = (u) => normaliserRole(u?.role) === 'choriste';
export const chargePresences = (u) => (u?.delegations || []).some((d) => d === 'presences' || d === 'presences-instru');

/** Tâches que l'on peut confier en plus du rôle */
export const DELEGATION_LABELS = {
  presences: 'Pointe la chorale voix',
  'presences-instru': 'Pointe la chorale instrumentale',
  'planning-instru': 'Planning instrumental'
};
export const DELEGATIONS_MEMBRE = ['presences', 'presences-instru'];
export const DELEGATIONS_DIRIGEANT = ['planning-instru'];

/** Chorales dont le membre fait partie (calculé par le serveur) */
export const choralesDeUser = (u) => (u?.choralesConcernees?.length ? u.choralesConcernees : ['Voix', 'Instrumentale']);
export const LIBELLE_CHORALE = { Voix: 'Chorale voix', Instrumentale: 'Chorale instrumentale' };

/** Peut créer et modifier les cantiques */
export const peutGererRepertoire = (u) => peut(u, 'repertoire.gerer');

export const roleLabel = (u) => ROLE_LABELS[u?.role] || u?.role || '';
