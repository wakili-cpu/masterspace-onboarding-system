import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import Login from './pages/Login';
import Register from './pages/Register';
import EmployeeDashboard from './pages/EmployeeDashboard';
import ManagerDashboard from './pages/ManagerDashboard';
import InternDashboard from './pages/InternDashboard';
import TaskList from './pages/TaskList';
import Assessment from './pages/Assessment';

// Component to apply theme to body
const ThemeApplier = ({ children }) => {
  const { theme } = useTheme();

  useEffect(() => {
    // Remove existing classes
    document.body.classList.remove('dark-mode', 'light-mode');
    
    // Apply current theme
    if (theme === 'dark') {
      document.body.classList.add('dark-mode');
    } else if (theme === 'light') {
      document.body.classList.add('light-mode');
    } else {
      // Default - follow system preference
      const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (systemPrefersDark) {
        document.body.classList.add('dark-mode');
      } else {
        document.body.classList.add('light-mode');
      }
    }
  }, [theme]);

  return <>{children}</>;
};

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  
  if (loading) return (
    <div className="flex justify-center items-center h-screen">
      <div className="spinner"></div>
    </div>
  );
  
  if (!user) return <Navigate to="/login" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'MANAGER') return <Navigate to="/manager" />;
    if (user.role === 'INTERN') return <Navigate to="/intern" />;
    return <Navigate to="/employee" />;
  }
  return children;
};

function App() {
  return (
    <Router>
      <ThemeProvider>
        <ThemeApplier>
          <AuthProvider>
            <Toaster position="top-right" />
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/employee" element={
                <ProtectedRoute allowedRoles={['EMPLOYEE']}>
                  <EmployeeDashboard />
                </ProtectedRoute>
              } />
              <Route path="/manager" element={
                <ProtectedRoute allowedRoles={['MANAGER', 'ADMIN']}>
                  <ManagerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/intern" element={
                <ProtectedRoute allowedRoles={['INTERN']}>
                  <InternDashboard />
                </ProtectedRoute>
              } />
              <Route path="/tasks" element={
                <ProtectedRoute>
                  <TaskList />
                </ProtectedRoute>
              } />
              <Route path="/assessment/:assignmentId" element={
                <ProtectedRoute>
                  <Assessment />
                </ProtectedRoute>
              } />
              <Route path="/" element={<Navigate to="/login" />} />
            </Routes>
          </AuthProvider>
        </ThemeApplier>
      </ThemeProvider>
    </Router>
  );
}

export default App;