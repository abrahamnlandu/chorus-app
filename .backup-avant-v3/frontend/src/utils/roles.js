// Rôles de l'application (voir backend/src/middlewares/auth.js)
export const ROLE_LABELS = {
  admin: 'Administrateur',
  dirigeant: 'Dirigeant',
  chef: 'Dirigeant',
  partitions: 'Gestionnaire des partitions',
  choriste: 'Choriste'
};

export const ROLES_ASSIGNABLES = ['admin', 'dirigeant', 'partitions', 'choriste'];

export const isAdmin = (u) => u?.role === 'admin';
export const isDirection = (u) => ['admin', 'dirigeant', 'chef'].includes(u?.role);
export const isPartitions = (u) => u?.role === 'partitions';
export const isChoriste = (u) => u?.role === 'choriste';
/** Peut gérer le répertoire, les partitions PDF et la bibliothèque audio */
export const peutGererRepertoire = (u) => isDirection(u) || isPartitions(u);

export const roleLabel = (u) => ROLE_LABELS[u?.role] || u?.role || '';
