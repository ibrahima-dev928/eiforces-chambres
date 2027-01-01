import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Batiments from './pages/Batiments.jsx';
import Chambres from './pages/Chambres.jsx';
import Stagiaires from './pages/Stagiaires.jsx';
import StagiaireDetail from './pages/StagiaireDetail.jsx';
import Affectations from './pages/Affectations.jsx';
import Renovations from './pages/Renovations.jsx';
import Signalements from './pages/Signalements.jsx';
import Equipements from './pages/Equipements.jsx';
import Utilisateurs from './pages/Utilisateurs.jsx';
import Permanences from './pages/Permanences.jsx';
import ChambreDetail from './pages/ChambreDetail';
import EtatNominatif from './pages/EtatNominatif';
import Documents from './pages/Documents';

function Protected() {
  const { user } = useAuth();
  return user ? <Layout /> : <Navigate to="/login" replace />;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route element={<Protected />}>
        <Route index element={<Dashboard />} />
        <Route path="batiments" element={<Batiments />} />
        <Route path="chambres" element={<Chambres />} />
        <Route path="stagiaires" element={<Stagiaires />} />
        <Route path="stagiaires/:id" element={<StagiaireDetail />} />
        <Route path="affectations" element={<Affectations />} />
        <Route path="renovations" element={<Renovations />} />
        <Route path="signalements" element={<Signalements />} />
        <Route path="equipements" element={<Equipements />} />
        <Route path="permanences" element={<Permanences />} />
        <Route path="utilisateurs" element={<Utilisateurs />} />
        <Route path="/chambres/:id" element={<ChambreDetail />} />
        <Route path="/etat-nominatif" element={<EtatNominatif />} />
        <Route path="/documents" element={<Documents />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}