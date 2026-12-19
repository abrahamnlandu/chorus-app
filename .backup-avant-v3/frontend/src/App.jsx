import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { isAdmin, isDirection, peutGererRepertoire } from './utils/roles';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Choristes from './pages/Choristes';
import ChoristeDetail from './pages/ChoristeDetail';
import Presences from './pages/Presences';
import PresenceDetail from './pages/PresenceDetail';
import PresenceForm from './pages/PresenceForm';
import AptitudeService from './pages/AptitudeService';
import Chants from './pages/Chants';
import ChantDetail from './pages/ChantDetail';
import ChantForm from './pages/ChantForm';
import Evenements from './pages/Evenements';
import EvenementForm from './pages/EvenementForm';
import Statistiques from './pages/Statistiques';
import Notifications from './pages/Notifications';
import Cotisations from './pages/Cotisations';
import Programmes from './pages/Programmes';
import ProgrammeForm from './pages/ProgrammeForm';
import ProgrammeDetail from './pages/ProgrammeDetail';
import AudioPage from './pages/AudioPage';
import Planning from './pages/Planning';
import Devoirs from './pages/Devoirs';
import DevoirDetail from './pages/DevoirDetail';
import DemandesPartitions from './pages/DemandesPartitions';
import SalonDirigeants from './pages/SalonDirigeants';
import Utilisateurs from './pages/Utilisateurs';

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

/** Restreint une page à certains rôles ; sinon retour au tableau de bord */
function Acces({ si, children }) {
  const { user } = useAuth();
  return si(user) ? children : <Navigate to="/" replace />;
}

const direction = isDirection;
const encadrement = peutGererRepertoire;

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />

        <Route path="planning" element={<Planning />} />
        <Route path="choristes" element={<Acces si={encadrement}><Choristes /></Acces>} />
        <Route path="choristes/:id" element={<Acces si={encadrement}><ChoristeDetail /></Acces>} />
        <Route path="presences" element={<Acces si={direction}><Presences /></Acces>} />
        <Route path="presences/nouveau" element={<Acces si={direction}><PresenceForm /></Acces>} />
        <Route path="presences/service" element={<Acces si={direction}><AptitudeService /></Acces>} />
        <Route path="presences/:id" element={<Acces si={direction}><PresenceDetail /></Acces>} />
        <Route path="evenements" element={<Evenements />} />
        <Route path="evenements/nouveau" element={<Acces si={direction}><EvenementForm /></Acces>} />
        <Route path="evenements/:id/modifier" element={<Acces si={direction}><EvenementForm /></Acces>} />

        <Route path="chants" element={<Chants />} />
        <Route path="chants/nouveau" element={<Acces si={encadrement}><ChantForm /></Acces>} />
        <Route path="chants/:id" element={<ChantDetail />} />
        <Route path="chants/:id/modifier" element={<Acces si={encadrement}><ChantForm /></Acces>} />
        <Route path="audio" element={<AudioPage />} />
        <Route path="devoirs" element={<Devoirs />} />
        <Route path="devoirs/:id" element={<DevoirDetail />} />
        <Route path="programmes" element={<Programmes />} />
        <Route path="programmes/nouveau" element={<Acces si={direction}><ProgrammeForm /></Acces>} />
        <Route path="programmes/:id" element={<ProgrammeDetail />} />
        <Route path="programmes/:id/modifier" element={<Acces si={direction}><ProgrammeForm /></Acces>} />

        <Route path="partitions" element={<Acces si={encadrement}><DemandesPartitions /></Acces>} />
        <Route path="salon" element={<Acces si={direction}><SalonDirigeants /></Acces>} />

        <Route path="cotisations" element={<Acces si={direction}><Cotisations /></Acces>} />
        <Route path="notifications" element={<Acces si={direction}><Notifications /></Acces>} />
        <Route path="statistiques" element={<Acces si={direction}><Statistiques /></Acces>} />
        <Route path="utilisateurs" element={<Acces si={isAdmin}><Utilisateurs /></Acces>} />
      </Route>
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
