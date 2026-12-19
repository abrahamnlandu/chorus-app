import {
  Home, Users, ClipboardCheck, Music, Calendar, BarChart3, Bell, Wallet, FileText,
  Headphones, CalendarRange, GraduationCap, FileMusic, MessagesSquare, ShieldCheck
} from 'lucide-react';
import { isAdmin, isDirection, isPartitions } from './utils/roles';

const tous = () => true;
const direction = (u) => isDirection(u);
const encadrement = (u) => isDirection(u) || isPartitions(u);

/**
 * Navigation de l'application.
 * - voir  : qui voit l'entrée (selon le rôle)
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
        badge: (a) => a?.remplacements, badgeTon: 'rose' },
      { to: '/choristes', label: 'Choristes', icon: Users, voir: encadrement, description: 'Membres de la chorale voix et instrumentale' },
      { to: '/presences', label: 'Présences', icon: ClipboardCheck, voir: direction, description: 'Listes de présence et aptitude au service' },
      { to: '/evenements', label: 'Événements', icon: Calendar, voir: tous, description: 'Concerts, sorties et dates particulières' }
    ]
  },
  {
    titre: 'Musique',
    items: [
      { to: '/chants', label: 'Répertoire', icon: Music, voir: tous, description: 'Cantiques, paroles et partitions PDF' },
      { to: '/audio', label: 'Bibliothèque audio', icon: Headphones, voir: tous, description: 'Enregistrements de la chorale' },
      { to: '/devoirs', label: 'Devoirs', icon: GraduationCap, voir: tous, description: 'Consignes, audios rendus et corrections',
        badge: (a) => a?.aCorriger ?? a?.devoirsARendre },
      { to: '/programmes', label: 'Programmes de culte', icon: FileText, voir: tous, description: 'Déroulement des cultes' }
    ]
  },
  {
    titre: 'Coordination',
    items: [
      { to: '/partitions', label: 'Demandes de partitions', icon: FileMusic, voir: encadrement, description: 'Cantiques à préparer, transmis au gestionnaire',
        badge: (a) => a?.demandesEnAttente ?? a?.demandesPretes },
      { to: '/salon', label: 'Salon des dirigeants', icon: MessagesSquare, voir: direction, description: 'Échanges et disponibilités entre dirigeants',
        badge: (a) => a?.nouveauxMessages }
    ]
  },
  {
    titre: 'Administration',
    items: [
      { to: '/cotisations', label: 'Cotisations', icon: Wallet, voir: direction, description: 'Cotisations en francs congolais et en dollars' },
      { to: '/notifications', label: 'Notifications', icon: Bell, voir: direction, description: 'Messages envoyés aux choristes' },
      { to: '/statistiques', label: 'Statistiques', icon: BarChart3, voir: direction, description: 'Participation et assiduité' },
      { to: '/utilisateurs', label: 'Utilisateurs', icon: ShieldCheck, voir: (u) => isAdmin(u), description: 'Comptes et rôles d\'accès' }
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
