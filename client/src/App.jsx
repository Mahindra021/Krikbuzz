import { useEffect, useCallback } from 'react';
import { Navigate, Route, Routes, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast, { Toaster } from 'react-hot-toast';
import AppShell from './components/layout/AppShell.jsx';
import HomePage from './pages/HomePage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import MatchCentrePage from './pages/MatchCentrePage.jsx';
import LeaderboardPage from './pages/LeaderboardPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import { logout } from './features/auth/authSlice.js';
import { useMatchStream } from './hooks/useMatchStream.js';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function ProtectedRoute({ children, requireAdmin = false }) {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (requireAdmin && user?.role !== 'admin') {
    return <Navigate to="/match/demo" replace />;
  }
  return children;
}

export default function App() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleRefresh = useCallback(() => {
    window.dispatchEvent(new CustomEvent('krikbuzz:refresh-match'));
  }, []);

  useMatchStream('demo', { onRefreshNeeded: handleRefresh });

  useEffect(() => {
    const onUnauthorized = () => {
      dispatch(logout());
      toast.error('Session expired. Please log in again.');
      navigate('/login');
    };
    window.addEventListener('krikbuzz:unauthorized', onUnauthorized);
    return () => window.removeEventListener('krikbuzz:unauthorized', onUnauthorized);
  }, [dispatch, navigate]);

  return (
    <AppShell>
      <ScrollToTop />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            fontSize: '13px',
            borderRadius: '10px',
            background: '#101D2E',
            color: '#FFFFFF',
            border: '1px solid #24364E',
          },
          success: {
            iconTheme: { primary: '#087F5B', secondary: '#FFFFFF' },
          },
          error: {
            iconTheme: { primary: '#DC3545', secondary: '#FFFFFF' },
          },
        }}
      />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="/match/:id" element={<MatchCentrePage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute requireAdmin>
              <AdminPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}
