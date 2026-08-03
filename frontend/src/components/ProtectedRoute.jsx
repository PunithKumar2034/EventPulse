import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export const AdminRoute = ({ children }) => {
  const { user, profile, loading } = useAuth();
  
  if (loading) return <div>Loading...</div>;

  if (!user || profile?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />; // Redirect non-admins to user dashboard
  }

  return children;
};
