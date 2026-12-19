// Correspondances métier → classes de badge du thème (voir index.css)

export const PUPITRES = ['Soprano', 'Alto', 'Tenor', 'Basse'];
export const SECTIONS = ['Voix', 'Instrumentale'];
export const ETATS_CIVILS = ['Célibataire', 'Marié(e)', 'Veuf/Veuve', 'Autre'];
export const FONCTIONS = ['Choriste', 'Dirigeant', 'Dirigeant responsable', 'Gestionnaire des partitions', 'Chef de pupitre', 'Instrumentiste', 'Autre'];
export const INSTRUMENTS = ['Clavier', 'Piano', 'Guitare solo', 'Guitare rythmique', 'Guitare basse', 'Batterie', 'Percussions', 'Saxophone', 'Trompette', 'Violon', 'Autre'];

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
  // Événements / présences / planning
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
  // Cotisations
  'Payé': 'tag-sage',
  'En attente': 'tag-gold',
  'En retard': 'tag-rose',
  // Programmes
  'Publié': 'tag-sage',
  'Validé': 'tag-sage',
  'Brouillon': 'tag-muted',
  // Planning
  'Confirmée': 'tag-sage',
  'À affecter': 'tag-gold',
  'En attente de réponse': 'tag-sky',
  'Remplaçant à désigner': 'tag-rose',
  'Annulée': 'tag-muted',
  // Devoirs
  'Ouvert': 'tag-sky',
  'Clôturé': 'tag-muted',
  'À corriger': 'tag-gold',
  'À reprendre': 'tag-rose',
  'Non rendu': 'tag-muted',
  // Demandes de partitions
  'Envoyée': 'tag-sky',
  'Lue': 'tag-cream',
  'En préparation': 'tag-gold',
  'Prête': 'tag-sage'
};

export const sectionTag = { Voix: 'tag-cream', Instrumentale: 'tag-sky' };

/** Chorales d'un membre : voix, instrumentale ou les deux (ancien champ « section » accepté) */
export const sectionsDe = (c) => (c?.sections?.length ? c.sections : [c?.section || 'Voix']);
export const estVoix = (c) => sectionsDe(c).includes('Voix');
export const estInstrumentiste = (c) => sectionsDe(c).includes('Instrumentale');
export const libelleSections = (c) => {
  const s = sectionsDe(c);
  if (s.length === 2) return 'Voix et instrumentale';
  return s[0] === 'Instrumentale' ? 'Chorale instrumentale' : 'Chorale voix';
};
/** Les dirigeants appartiennent d'office aux deux chorales */
export const FONCTIONS_DIRIGEANTS = ['Dirigeant', 'Dirigeant responsable'];

/** Formats de partitions (voir backend/src/models/Recueil.js) */
export const FORMATS = ['Format Haïti', 'Recueil', 'Recueil imprimé', 'Recueil agrafé', 'Partition libre'];
export const FORMATS_DETAIL = {
  'Format Haïti': 'Partitions au format Haïti',
  Recueil: 'Premier groupe de recueils',
  'Recueil imprimé': 'Recueils imprimés',
  'Recueil agrafé': 'Recueils agrafés',
  'Partition libre': 'Hors recueil, rangées dans un classeur'
};
export const formatTag = {
  'Format Haïti': 'tag-coral',
  Recueil: 'tag-gold',
  'Recueil imprimé': 'tag-sky',
  'Recueil agrafé': 'tag-sage',
  'Partition libre': 'tag-cream'
};

export const initiale = (nom) => (nom || '?').charAt(0).toUpperCase();

export const nomComplet = (c) => [c?.genre, c?.prenom, c?.nom].filter(Boolean).join(' ');

/** Tranche d'âge calculée à partir de la date de naissance */
export const TRANCHES_AGE = ['Enfants', 'Adolescents', 'Jeunes', 'Adultes', 'Aînés'];
export function age(dateNaissance) {
  if (!dateNaissance) return null;
  const d = new Date(dateNaissance);
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  if (now < new Date(now.getFullYear(), d.getMonth(), d.getDate())) a--;
  return a;
}
export function trancheAge(dateNaissance) {
  const a = age(dateNaissance);
  if (a === null) return null;
  if (a < 13) return 'Enfants';
  if (a < 18) return 'Adolescents';
  if (a < 36) return 'Jeunes';
  if (a < 60) return 'Adultes';
  return 'Aînés';
}
export const TRANCHES_DETAIL = {
  Enfants: 'moins de 13 ans',
  Adolescents: '13 à 17 ans',
  Jeunes: '18 à 35 ans',
  Adultes: '36 à 59 ans',
  'Aînés': '60 ans et plus'
};

/** Dates : les dates sont enregistrées à minuit UTC */
export const formatDate = (d, opts = { weekday: 'long', day: 'numeric', month: 'long' }) =>
  new Date(d).toLocaleDateString('fr-FR', { timeZone: 'UTC', ...opts });

export const isoJour = (d = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

/** Lundi de la semaine contenant d (date locale) */
export const lundiDe = (d = new Date()) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const jour = (x.getDay() + 6) % 7; // lundi = 0
  x.setDate(x.getDate() - jour);
  return x;
};

export const tailleFichier = (octets) => {
  if (!octets) return '';
  if (octets < 1024 * 1024) return `${Math.round(octets / 1024)} Ko`;
  return `${(octets / 1024 / 1024).toFixed(1)} Mo`;
};

export const depuis = (date) => {
  const s = Math.round((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return 'à l\'instant';
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) return `il y a ${Math.floor(s / 86400)} j`;
  return new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};
