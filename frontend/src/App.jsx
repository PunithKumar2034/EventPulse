import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { UserDashboard } from './pages/UserDashboard';
import { EventsPage } from './pages/EventsPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { Registration } from './pages/Registration';
import { MyTickets } from './pages/MyTickets';
import { Scanner } from './pages/Scanner';
import { Leaderboard } from './pages/Leaderboard';
import { EventResults } from './pages/EventResults';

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
                <UserDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/events" 
            element={
              <ProtectedRoute>
                <EventsPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/events/:id/register" 
            element={
              <ProtectedRoute>
                <Registration />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/my-tickets" 
            element={
              <ProtectedRoute>
                <MyTickets />
              </ProtectedRoute>
            } 
          />
          
          {/* Public / Any Auth */}
          <Route path="/leaderboard" element={<Leaderboard />} />
          
          {/* Admin Only Routes (to be added in later phases) */}
          <Route 
            path="/admin" 
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            } 
          />
          <Route 
            path="/admin/scanner" 
            element={
              <AdminRoute>
                <Scanner />
              </AdminRoute>
            } 
          />
          <Route 
            path="/admin/events/:id/results" 
            element={
              <AdminRoute>
                <EventResults />
              </AdminRoute>
            } 
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
