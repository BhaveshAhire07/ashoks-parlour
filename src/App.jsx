import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { logSecurityEvent } from './utils/security';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Careers from './components/Careers';
import Footer from './components/Footer';
import BookingModal from './components/BookingModal';
import WhatsAppButton from './components/WhatsAppButton';
import ScrollToTop from './components/ScrollToTop';

const Login = lazy(() => import('./pages/Login'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const UserProfile = lazy(() => import('./pages/UserProfile'));

const ProtectedRoute = ({ children, role }) => {
  const { user } = useAuth();
  const isUnauthorized = !user || (role && user.role !== role);

  useEffect(() => {
    if (role === 'admin' && isUnauthorized) {
      logSecurityEvent(
        'UNAUTHORIZED_ADMIN_ACCESS',
        `Blocked access to /admin by ${user?.email || 'unauthenticated visitor'}.`,
        'high'
      );
    }
  }, [isUnauthorized, role, user?.email]);

  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
};

const PageLoader = () => (
  <div className="min-h-screen bg-charcoal-950 flex items-center justify-center">
    <div className="w-10 h-10 border-2 border-gold-500/30 border-t-gold-500 rounded-full animate-spin" />
  </div>
);

const AppContent = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleOpenBooking = () => {
    if (!user) {
      navigate('/login');
    } else {
      setIsModalOpen(true);
    }
  };

  // Hide main navigation and footers on specific standalone pages
  const isStandalonePage = location.pathname.startsWith('/admin') || location.pathname === '/login';

  return (
    <div className="bg-charcoal-900 min-h-screen text-white selection:bg-gold-500 selection:text-charcoal-900">
      <ScrollToTop />
      {!isStandalonePage && <Navbar onOpenBooking={handleOpenBooking} />}
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Home onOpenBooking={handleOpenBooking} />} />
          <Route path="/home" element={<Home onOpenBooking={handleOpenBooking} />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute role="user">
                <UserProfile onOpenBooking={handleOpenBooking} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      {!isStandalonePage && <Footer />}
      {!isStandalonePage && <WhatsAppButton />}
      {!isStandalonePage && <BookingModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />}
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;
