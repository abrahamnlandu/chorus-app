import {
  Home, Users, ClipboardCheck, Music, Calendar, BarChart3, Bell, Wallet, FileText,
  Headphones, CalendarRange, GraduationCap, FileMusic, MessagesSquare, ShieldCheck, Library, UserCog,
  MessageCircle, Mail, ListMusic
} from 'lucide-react';
import { peut } from './utils/roles';

const tous = () => true;
const si = (...permissions) => (u) => permissions.some((p) => peut(u, p));

/**
 * Navigation de l'application.
 * - voir  : qui voit l'entrée (selon les autorisations, voir utils/permissions.js)
 * - badge : fonction qui lit le compteur dans le résumé d'activité
 */
export const NAVIGATION = [
  {
    titre: 'Accueil',
    items: [
      { to: '/', label: 'Tableau de bord', icon: Home, voir: tous, description: 'Vue d\'ensemble de la chorale' }
    ]
  },
  {
    titre: 'Vie de la chorale',
    items: [
      { to: '/planning', label: 'Planning', icon: CalendarRange, voir: tous, description: 'Répétitions, cultes et dirigeants de la semaine',
        badge: (a) => (a?.seancesAAffecter || 0) + (a?.remplacements || 0) + (a?.reponsesAttendues || 0) || null, badgeTon: 'rose' },
      { to: '/choristes', label: 'Choristes', icon: Users, voir: si('choristes.voir'), description: 'Membres de la chorale voix et instrumentale' },
      { to: '/presences', label: 'Présences', icon: ClipboardCheck, voir: si('presences.voir'), description: 'Listes de présence et aptitude au service',
        badge: (a) => a?.pointagesConfies },
      { to: '/evenements', label: 'Événements', icon: Calendar, voir: tous, description: 'Concerts, sorties et dates particulières' }
    ]
  },
  {
    titre: 'Musique',
    items: [
      { to: '/chants', label: 'Répertoire', icon: Music, voir: tous, description: 'Cantiques, paroles et partitions' },
      { to: '/cantiques-chantes', label: 'Cantiques chantés', icon: ListMusic, voir: tous, description: 'Ce qui a été chanté à chaque répétition et culte, et qui a dirigé',
        badge: (a) => a?.comptesRendusAPublier, badgeTon: 'rose' },
      { to: '/partitheque', label: 'Classement des partitions', icon: Library, voir: si('partitions.gerer'), description: 'Format Haïti, recueils et partitions libres' },
      { to: '/audio', label: 'Bibliothèque audio', icon: Headphones, voir: tous, description: 'Enregistrements de la chorale' },
      { to: '/devoirs', label: 'Devoirs', icon: GraduationCap, voir: tous, description: 'Consignes, audios rendus et corrections',
        badge: (a) => a?.aCorriger ?? a?.devoirsARendre },
      { to: '/programmes', label: 'Programmes de culte', icon: FileText, voir: tous, description: 'Déroulement des cultes' }
    ]
  },
  {
    titre: 'Échanges',
    items: [
      { to: '/discussion', label: 'Discussion de la chorale', icon: MessageCircle, voir: tous, description: 'Espace commun de tous les membres',
        badge: (a) => a?.nouveauxMessagesChorale },
      { to: '/messages', label: 'Messages privés', icon: Mail, voir: tous, description: 'Écrire au dirigeant responsable ou au dirigeant de la séance',
        badge: (a) => a?.messagesPrivesNonLus, badgeTon: 'rose' }
    ]
  },
  {
    titre: 'Coordination',
    items: [
      { to: '/partitions', label: 'Demandes de partitions', icon: FileMusic, voir: si('demandes.creer', 'demandes.traiter'), description: 'Cantiques à préparer, transmis au gestionnaire',
        badge: (a) => a?.demandesEnAttente ?? a?.demandesPretes },
      { to: '/equipe', label: 'Équipe des dirigeants', icon: UserCog, voir: si('equipe.gerer'), description: 'Affectations, réponses et délégations',
        badge: (a) => a?.volontairesProposes },
      { to: '/salon', label: 'Salon des dirigeants', icon: MessagesSquare, voir: si('salon.acceder'), description: 'Échanges et disponibilités entre dirigeants',
        badge: (a) => a?.nouveauxMessages }
    ]
  },
  {
    titre: 'Administration',
    items: [
      { to: '/cotisations', label: 'Cotisations', icon: Wallet, voir: si('cotisations.voir'), description: 'Cotisations en francs congolais et en dollars' },
      { to: '/notifications', label: 'Notifications', icon: Bell, voir: si('notifications.envoyer'), description: 'Messages envoyés aux choristes' },
      { to: '/statistiques', label: 'Statistiques', icon: BarChart3, voir: si('statistiques.voir'), description: 'Participation et assiduité' },
      { to: '/utilisateurs', label: 'Utilisateurs', icon: ShieldCheck, voir: si('utilisateurs.gerer'), description: 'Comptes, rôles et accès' }
    ]
  }
];

export const navigationPour = (user) =>
  NAVIGATION
    .map((s) => ({ ...s, items: s.items.filter((i) => i.voir(user)) }))
    .filter((s) => s.items.length);

/** Retrouve l'entrée de navigation correspondant à un chemin */
export const entreePour = (pathname) => {
  let best = null;
  NAVIGATION.forEach((s) => s.items.forEach((i) => {
    const match = i.to === '/' ? pathname === '/' : pathname === i.to || pathname.startsWith(`${i.to}/`);
    if (match && (!best || i.to.length > best.item.to.length)) best = { section: s.titre, item: i };
  }));
  return best;
};
