import { lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { peut } from './utils/roles';
import Layout from './components/Layout';
import Login from './pages/Login';
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Choristes = lazy(() => import('./pages/Choristes'));
const ChoristeDetail = lazy(() => import('./pages/ChoristeDetail'));
const Presences = lazy(() => import('./pages/Presences'));
const PresenceDetail = lazy(() => import('./pages/PresenceDetail'));
const PresenceForm = lazy(() => import('./pages/PresenceForm'));
const AptitudeService = lazy(() => import('./pages/AptitudeService'));
const Chants = lazy(() => import('./pages/Chants'));
const ChantDetail = lazy(() => import('./pages/ChantDetail'));
const ChantForm = lazy(() => import('./pages/ChantForm'));
const Evenements = lazy(() => import('./pages/Evenements'));
const EvenementForm = lazy(() => import('./pages/EvenementForm'));
const Statistiques = lazy(() => import('./pages/Statistiques'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Cotisations = lazy(() => import('./pages/Cotisations'));
const Programmes = lazy(() => import('./pages/Programmes'));
const ProgrammeForm = lazy(() => import('./pages/ProgrammeForm'));
const ProgrammeDetail = lazy(() => import('./pages/ProgrammeDetail'));
const AudioPage = lazy(() => import('./pages/AudioPage'));
const Planning = lazy(() => import('./pages/Planning'));
const Devoirs = lazy(() => import('./pages/Devoirs'));
const DevoirDetail = lazy(() => import('./pages/DevoirDetail'));
const DemandesPartitions = lazy(() => import('./pages/DemandesPartitions'));
const SalonDirigeants = lazy(() => import('./pages/SalonDirigeants'));
const Utilisateurs = lazy(() => import('./pages/Utilisateurs'));
const Partitheque = lazy(() => import('./pages/Partitheque'));
const Equipe = lazy(() => import('./pages/Equipe'));
const ChatChorale = lazy(() => import('./pages/ChatChorale'));
const Messagerie = lazy(() => import('./pages/Messagerie'));
const CantiquesChantes = lazy(() => import('./pages/CantiquesChantes'));

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="flex flex-col items-center justify-center h-screen gap-4 text-cream-400">
      <div className="w-10 h-10 rounded-full border-2 border-navy-700 border-t-coral-500 animate-spin" />
      Chargement…
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

/** Restreint une page à une autorisation (voir utils/permissions.js) ; sinon retour au tableau de bord */
function Acces({ si, children }) {
  const { user } = useAuth();
  return peut(user, si) ? children : <Navigate to="/" replace />;
}

function AccesUn({ si, children }) {
  const { user } = useAuth();
  return si.some((p) => peut(user, p)) ? children : <Navigate to="/" replace />;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />

        <Route path="planning" element={<Planning />} />
        <Route path="choristes" element={<Acces si="choristes.voir"><Choristes /></Acces>} />
        <Route path="choristes/:id" element={<Acces si="choristes.voir"><ChoristeDetail /></Acces>} />
        <Route path="presences" element={<Acces si="presences.voir"><Presences /></Acces>} />
        <Route path="presences/nouveau" element={<Acces si="presences.pointer"><PresenceForm /></Acces>} />
        <Route path="presences/service" element={<Acces si="presences.voir"><AptitudeService /></Acces>} />
        <Route path="presences/:id/modifier" element={<Acces si="presences.pointer"><PresenceForm /></Acces>} />
        <Route path="presences/:id" element={<Acces si="presences.voir"><PresenceDetail /></Acces>} />
        <Route path="evenements" element={<Evenements />} />
        <Route path="evenements/nouveau" element={<Acces si="evenements.gerer"><EvenementForm /></Acces>} />
        <Route path="evenements/:id/modifier" element={<Acces si="evenements.gerer"><EvenementForm /></Acces>} />

        <Route path="chants" element={<Chants />} />
        <Route path="chants/nouveau" element={<Acces si="repertoire.gerer"><ChantForm /></Acces>} />
        <Route path="chants/:id" element={<ChantDetail />} />
        <Route path="chants/:id/modifier" element={<Acces si="repertoire.gerer"><ChantForm /></Acces>} />
        <Route path="audio" element={<AudioPage />} />
        <Route path="devoirs" element={<Devoirs />} />
        <Route path="devoirs/:id" element={<DevoirDetail />} />
        <Route path="programmes" element={<Programmes />} />
        <Route path="programmes/nouveau" element={<Acces si="programmes.gerer"><ProgrammeForm /></Acces>} />
        <Route path="programmes/:id" element={<ProgrammeDetail />} />
        <Route path="programmes/:id/modifier" element={<Acces si="programmes.gerer"><ProgrammeForm /></Acces>} />

        <Route path="partitions" element={<AccesUn si={['demandes.creer', 'demandes.traiter']}><DemandesPartitions /></AccesUn>} />
        <Route path="partitheque" element={<Acces si="partitions.gerer"><Partitheque /></Acces>} />
        <Route path="equipe" element={<Acces si="equipe.gerer"><Equipe /></Acces>} />
        <Route path="salon" element={<Acces si="salon.acceder"><SalonDirigeants /></Acces>} />
        <Route path="discussion" element={<ChatChorale />} />
        <Route path="messages" element={<Messagerie />} />
        <Route path="messages/:userId" element={<Messagerie />} />
        <Route path="cantiques-chantes" element={<CantiquesChantes />} />

        <Route path="cotisations" element={<Acces si="cotisations.voir"><Cotisations /></Acces>} />
        <Route path="notifications" element={<Acces si="notifications.envoyer"><Notifications /></Acces>} />
        <Route path="statistiques" element={<Acces si="statistiques.voir"><Statistiques /></Acces>} />
        <Route path="utilisateurs" element={<Acces si="utilisateurs.gerer"><Utilisateurs /></Acces>} />
      </Route>
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
