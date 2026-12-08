import { lazy, Suspense, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';
import FindDoctorsPage from './pages/FindDoctorsPage';
import HealthRecordsPage from './pages/HealthRecordsPage';
import ProfilePage from './pages/ProfilePage';
import { Loader } from './components/Feedback';
import { useAuth } from './context/AuthContext';

// Downloaded only when /doctor is rendered for a signed-in doctor.
const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));

export default function App() {
  const { token } = useAuth();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const isAuthPage = pathname === '/' || !token;

  const routes = (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/book" element={<ProtectedRoute><BookAppointmentPage /></ProtectedRoute>} />
      <Route path="/my-appointments" element={<ProtectedRoute><MyAppointmentsPage /></ProtectedRoute>} />
      <Route path="/doctors" element={<ProtectedRoute><FindDoctorsPage /></ProtectedRoute>} />
      <Route path="/health-records" element={<ProtectedRoute><HealthRecordsPage /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
      <Route
        path="/doctor"
        element={
          <ProtectedRoute requiredRole="doctor">
            <Suspense fallback={<Loader text="Loading doctor tools…" />}><DoctorPanel /></Suspense>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<div className="state"><h2>Page not found</h2><Link to="/" className="btn primary">Go home</Link></div>} />
    </Routes>
  );

  if (isAuthPage) return routes;

  return (
    <div className={`app-shell ${collapsed ? 'collapsed' : ''}`}>
      <NavBar collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)}>
        <main className="page-container">{routes}</main>
      </NavBar>
    </div>
  );
}
