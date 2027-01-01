// Correspondances métier → classes de badge du thème (voir index.css)

export const PUPITRES = ['Soprano', 'Alto', 'Tenor', 'Basse'];
export const SECTIONS = ['Voix', 'Instrumentale'];
export const ETATS_CIVILS = ['Célibataire', 'Marié(e)', 'Veuf/Veuve', 'Autre'];
export const FONCTIONS = ['Choriste', 'Dirigeant', 'Dirigeant responsable', 'Gestionnaire des partitions', 'Chef de pupitre', 'Instrumentiste', 'Autre'];
export const INSTRUMENTS = ['Piano', 'Violon', 'Violoncelle', 'Flûte', 'Guitare', 'Contrebasse', 'Mélodica', 'Saxophone', 'Harpe', 'Autre'];

/** Titre de groupe dans les listes : les musiciens par instrument */
export const PLURIEL_INSTRUMENTS = {
  Piano: 'Pianistes',
  Violon: 'Violonistes',
  Violoncelle: 'Violoncellistes',
  'Flûte': 'Flûtistes',
  Guitare: 'Guitaristes',
  Contrebasse: 'Contrebassistes',
  'Mélodica': 'Mélodicistes',
  Saxophone: 'Saxophonistes',
  Harpe: 'Harpistes',
  Autre: 'Autres instruments'
};
export const musiciensDe = (instrument) => PLURIEL_INSTRUMENTS[instrument] || (instrument || 'Instrument non précisé');

/**
 * Regroupe une liste de membres : par voix (Soprano, Alto, Tenor, Basse) ou par instrument.
 * Renvoie [[titre, membres]] dans l'ordre d'affichage, groupes vides retirés.
 */
const parPrenom = (a, b) => `${a.prenom || ''} ${a.nom}`.localeCompare(`${b.prenom || ''} ${b.nom}`, 'fr');
export const LIBELLE_PUPITRE = { Soprano: 'Soprano', Alto: 'Alto', Tenor: 'Ténor', Basse: 'Basse' };
export function grouperParVoix(membres) {
  const groupes = PUPITRES.map((p) => [LIBELLE_PUPITRE[p], membres.filter((m) => m.pupitre === p).sort(parPrenom)]);
  groupes.push(['Voix non précisée', membres.filter((m) => !PUPITRES.includes(m.pupitre)).sort(parPrenom)]);
  return groupes.filter(([, l]) => l.length);
}
/** Groupes d'une liste de présence : voix par pupitre, instrumentistes par instrument */
// Les apprenants sont regroupés à part, après les membres de la chorale
export function groupesAppel(membres, section) {
  const apprenants = (ch, titre) => {
    const l = membres.filter((c) => estApprenant(c, ch)).sort(parPrenom);
    return l.length ? [[titre, l]] : [];
  };
  if (section === 'Instrumentale') {
    return [...grouperParInstrument(membres.filter((c) => !estApprenant(c, 'Instrumentale'))), ...apprenants('Instrumentale', 'Apprenants')];
  }
  if (section === 'Voix') {
    return [...grouperParVoix(membres.filter((c) => !estApprenant(c, 'Voix'))), ...apprenants('Voix', 'Apprenants')];
  }
  // Les deux chorales : chacun figure une seule fois
  const voix = membres.filter((c) => estMembre(c, 'Voix'));
  const instru = membres.filter((c) => !estMembre(c, 'Voix') && estMembre(c, 'Instrumentale'));
  const reste = membres.filter((c) => !estMembre(c, 'Voix') && !estMembre(c, 'Instrumentale'));
  const av = reste.filter((c) => estApprenant(c, 'Voix')).sort(parPrenom);
  const ai = reste.filter((c) => !estApprenant(c, 'Voix')).sort(parPrenom);
  return [
    ...grouperParVoix(voix), ...grouperParInstrument(instru),
    ...(av.length ? [['Apprenants · voix', av]] : []), ...(ai.length ? [['Apprenants · instrumentale', ai]] : [])
  ];
}
export function grouperParInstrument(membres) {
  const ordre = [...INSTRUMENTS, ...new Set(membres.map((m) => m.instrument).filter((i) => i && !INSTRUMENTS.includes(i)))];
  const groupes = ordre.map((i) => [musiciensDe(i), membres.filter((m) => m.instrument === i).sort(parPrenom)]);
  groupes.push(['Instrument non précisé', membres.filter((m) => !m.instrument).sort(parPrenom)]);
  return groupes.filter(([, l]) => l.length);
}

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
  'En attente': 'tag-gold',
  'Publié': 'tag-sage',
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
/** Apprenants : encadrés dans l'apprentissage avant de rejoindre la chorale voix ou instrumentale */
export const apprentissageDe = (c) => (c?.apprentissage || []).filter((s) => sectionsDe(c).includes(s));
export const estApprenant = (c, section) => (section ? apprentissageDe(c).includes(section) : apprentissageDe(c).length > 0);
/** Membre à part entière de cette chorale (pas en apprentissage) */
export const estMembre = (c, section) => sectionsDe(c).includes(section) && !estApprenant(c, section);
/** Apprenant dans toutes les chorales pointées (section : Voix, Instrumentale ou Toute la chorale) : absent des répétitions sauf s'il y est appelé */
export const apprenantSeulement = (c, section) => {
  const ch = sectionsDe(c).filter((x) => section === 'Toute la chorale' || x === section);
  return ch.length > 0 && ch.every((x) => estApprenant(c, x));
};
export const estRepetition = (type) => type === 'Répétition' || type === 'Répétition générale';
export const libelleApprenant = (section) => (section === 'Instrumentale' ? 'Apprenant instrumentale' : 'Apprenant voix');
export const libelleSections = (c) => {
  const s = sectionsDe(c);
  const mot = (x) => (estApprenant(c, x) ? `apprenant ${x === 'Voix' ? 'voix' : 'instrumentale'}` : x === 'Voix' ? 'chorale voix' : 'chorale instrumentale');
  const texte = s.map(mot).join(' et ');
  return texte.charAt(0).toUpperCase() + texte.slice(1);
};
/** Les dirigeants appartiennent d'office aux deux chorales */
export const FONCTIONS_DIRIGEANTS = ['Dirigeant', 'Dirigeant responsable'];

/** Formats de partitions (voir backend/src/models/Recueil.js) */
export const FORMATS = ['Recueil Hymne', 'Recueil agrafé', 'Farde étui', 'Partition libre'];
export const FORMATS_DETAIL = {
  'Recueil Hymne': "Recueils d'hymnes",
  'Recueil agrafé': 'Recueils agrafés',
  'Farde étui': 'Partitions rangées en farde étui',
  'Partition libre': 'Feuilles hors recueil'
};
export const formatTag = {
  'Recueil Hymne': 'tag-coral',
  'Recueil agrafé': 'tag-gold',
  'Farde étui': 'tag-sky',
  'Partition libre': 'tag-cream'
};

export const initiale = (nom) => (nom || '?').charAt(0).toUpperCase();

/** Frère → Fr., Sœur → Sr. */
export const GENRE_COURT = { 'Frère': 'Fr.', 'Sœur': 'Sr.', Soeur: 'Sr.' };
export const genreCourt = (g) => GENRE_COURT[g] || g || '';
/** Nom affiché : « Fr. Prénom Nom » (le prénom d'abord) */
export const nomComplet = (c) => [genreCourt(c?.genre), c?.prenom, c?.nom].filter(Boolean).join(' ');
/** Sans le titre : « Prénom Nom » */
export const prenomNom = (c) => [c?.prenom, c?.nom].filter(Boolean).join(' ');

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
