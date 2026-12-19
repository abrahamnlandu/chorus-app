import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Choristes from './pages/Choristes';
import ChoristeDetail from './pages/ChoristeDetail';
import Presences from './pages/Presences';
import PresenceDetail from './pages/PresenceDetail';
import PresenceForm from './pages/PresenceForm';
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

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="flex flex-col items-center justify-center h-screen gap-4 text-cream-400">
      <div className="w-10 h-10 rounded-full border-2 border-navy-700 border-t-coral-500 animate-spin" />
      Chargement...
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="choristes" element={<Choristes />} />
        <Route path="choristes/:id" element={<ChoristeDetail />} />
        <Route path="presences" element={<Presences />} />
        <Route path="presences/nouveau" element={<PresenceForm />} />
        <Route path="presences/:id" element={<PresenceDetail />} />
        <Route path="chants" element={<Chants />} />
        <Route path="chants/nouveau" element={<ChantForm />} />
        <Route path="chants/:id" element={<ChantDetail />} />
        <Route path="chants/:id/modifier" element={<ChantForm />} />
        <Route path="evenements" element={<Evenements />} />
        <Route path="evenements/nouveau" element={<EvenementForm />} />
        <Route path="evenements/:id/modifier" element={<EvenementForm />} />
        <Route path="statistiques" element={<Statistiques />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="cotisations" element={<Cotisations />} />
        <Route path="programmes" element={<Programmes />} />
        <Route path="programmes/nouveau" element={<ProgrammeForm />} />
        <Route path="programmes/:id" element={<ProgrammeDetail />} />
        <Route path="programmes/:id/modifier" element={<ProgrammeForm />} />
        <Route path="audio" element={<AudioPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}