/**
 * Jours fériés de la République démocratique du Congo (dates fixes).
 * Un culte a lieu chaque jour férié ; s'il tombe un jour de culte, le culte a lieu le matin.
 * Copie de backend/src/config/joursFeries.js : modifiez les deux ensemble.
 */
export const JOURS_FERIES = [
  [1, 1, 'Nouvel An'],
  [1, 4, 'Journée des Martyrs de l\'indépendance'],
  [1, 16, 'Journée du Héros national Laurent-Désiré Kabila'],
  [1, 17, 'Journée du Héros national Patrice-Emery Lumumba'],
  [4, 6, 'Journée du combat de Simon Kimbangu et de la conscience africaine'],
  [5, 1, 'Fête du Travail'],
  [5, 17, 'Journée de la Révolution et des Forces armées'],
  [6, 30, 'Fête de l\'Indépendance'],
  [8, 1, 'Fête des Parents'],
  [8, 2, 'Journée du génocide congolais (Genocost)'],
  [12, 25, 'Noël']
];

/** Nom du jour férié de cette date (UTC), ou null */
export const ferieDu = (date) => {
  const d = new Date(date);
  const f = JOURS_FERIES.find(([m, j]) => d.getUTCMonth() + 1 === m && d.getUTCDate() === j);
  return f ? f[2] : null;
};
