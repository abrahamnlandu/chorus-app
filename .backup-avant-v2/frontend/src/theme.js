// Correspondances métier → classes de badge du thème (voir index.css)

export const PUPITRES = ['Soprano', 'Alto', 'Tenor', 'Basse'];

export const pupitreTag = {
  Soprano: 'tag-coral',
  Alto: 'tag-gold',
  Tenor: 'tag-sky',
  Basse: 'tag-sage'
};

// Couleur pleine des barres de répartition par pupitre
export const pupitreBar = {
  Soprano: 'bg-coral-500',
  Alto: 'bg-gold-400',
  Tenor: 'bg-sky-400',
  Basse: 'bg-sage-400'
};

export const typeTag = {
  // Événements / présences
  Culte: 'tag-coral',
  'Répétition': 'tag-sky',
  'Répétition générale': 'tag-gold',
  Concert: 'tag-cream',
  // Audio
  Enregistrement: 'tag-coral',
  Accompagnement: 'tag-sage',
  Instrumental: 'tag-gold',
  // Notifications
  Convocation: 'tag-coral',
  Rappel: 'tag-gold',
  Annonce: 'tag-sky',
  Urgent: 'tag-rose',
  Info: 'tag-muted',
  Autre: 'tag-muted'
};

export const statutTag = {
  'Payé': 'tag-sage',
  'En attente': 'tag-gold',
  'En retard': 'tag-rose',
  'Publié': 'tag-sage',
  'Validé': 'tag-sky',
  'Brouillon': 'tag-muted'
};

export const initiale = (nom) => (nom || '?').charAt(0).toUpperCase();
