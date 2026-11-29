import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

export default function ProtectedRoute({ children, requireAdmin = false, requireDriver = false }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner fullScreen label="Verifying session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  if (requireAdmin && user?.role !== 'admin') {
    return <Navigate to={user?.role === 'driver' ? '/driver' : '/dashboard'} replace />;
  }

  if (requireDriver && !['driver', 'admin'].includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
