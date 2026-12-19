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
  admin: 'Gère la plateforme : comptes, rôles, cotisations. Tous les droits.',
  responsable: 'Dirigeant qui organise la semaine, affecte les dirigeants et confie la liste de présence.',
  dirigeant: 'Dirige les séances qui lui sont confiées, gère le répertoire, donne et corrige les devoirs.',
  partitions: 'Prépare et classe les partitions demandées par les dirigeants. Rend ses devoirs comme choriste.',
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
export const chargePresences = (u) => (u?.delegations || []).includes('presences');

/** Peut créer et modifier les cantiques */
export const peutGererRepertoire = (u) => peut(u, 'repertoire.gerer');

export const roleLabel = (u) => ROLE_LABELS[u?.role] || u?.role || '';
