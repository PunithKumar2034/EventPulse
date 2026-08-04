import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { UserDashboard } from './pages/UserDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { Registration } from './pages/Registration';
import { MyTickets } from './pages/MyTickets';
import { Scanner } from './pages/Scanner';
import { Leaderboard } from './pages/Leaderboard';
import { EventResults } from './pages/EventResults';
import { Layout } from './components/Layout';

import { CreateEvent } from './pages/CreateEvent';
import { VerifyTicket } from './pages/VerifyTicket';

// A small router component that routes based on role
const RoleBasedDashboard = () => {
  const { profile, loading } = useAuth();
  
  if (loading) return <div>Loading...</div>;
  
  if (profile?.role === 'admin') {
    return <AdminDashboard />;
  }
  return <UserDashboard />;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          
          {/* Protected Routes */}
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <Layout><RoleBasedDashboard /></Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/events/:id/register" 
            element={
              <ProtectedRoute>
                <Layout><Registration /></Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/my-tickets" 
            element={
              <ProtectedRoute>
                <Layout><MyTickets /></Layout>
              </ProtectedRoute>
            } 
          />
          
          {/* Public / Any Auth */}
          <Route path="/leaderboard" element={<Layout><Leaderboard /></Layout>} />
          <Route path="/verify-ticket" element={<Layout><VerifyTicket /></Layout>} />
          
          {/* Admin Only Routes (to be added in later phases) */}
          <Route 
            path="/admin" 
            element={
              <AdminRoute>
                <Layout><AdminDashboard /></Layout>
              </AdminRoute>
            } 
          />
          <Route 
            path="/admin/events/new" 
            element={
              <AdminRoute>
                <Layout><CreateEvent /></Layout>
              </AdminRoute>
            } 
          />
          <Route 
            path="/admin/scanner" 
            element={
              <AdminRoute>
                <Layout><Scanner /></Layout>
              </AdminRoute>
            } 
          />
          <Route 
            path="/admin/events/:id/results" 
            element={
              <AdminRoute>
                <Layout><EventResults /></Layout>
              </AdminRoute>
            } 
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
