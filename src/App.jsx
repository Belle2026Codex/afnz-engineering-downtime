import React from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AppShell from './components/AppShell.jsx';
import { AuthProvider, canViewEngineeringPerformance, useAuth } from './auth.jsx';
import { AccessDenied, Dashboard, DowntimeCase, MachineProfile } from './pages/Pages.jsx';
import { routes } from './routes.jsx';

function ProtectedRoute({ route }) {
  const { currentUser } = useAuth();
  const location = useLocation();

  if (route.permission === 'engineering-performance' && !canViewEngineeringPerformance(currentUser)) {
    return <AccessDenied attemptedPath={location.pathname} />;
  }
  if (route.permission === 'system-administrator' && currentUser.role !== 'System Administrator') {
    return <AccessDenied attemptedPath={location.pathname} />;
  }

  return route.element;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Dashboard />} />
          {routes.map((route) => (
            <Route key={route.path} path={route.path} element={<ProtectedRoute route={route} />} />
          ))}
          <Route path="/downtime-case/:reference" element={<DowntimeCase />} />
          <Route path="/machines/:machineId" element={<MachineProfile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
