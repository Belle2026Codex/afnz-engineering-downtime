import React, { createContext, useContext, useMemo } from 'react';
import { useSharedData } from './sharedData.jsx';

export const engineeringDashboardRoles = [
  'CEO',
  'Engineering Manager',
  'System Administrator'
];

const defaultUser = { name: 'Plant Operator', email: '', role: 'Operator', anonymous: true };

const AuthContext = createContext({ currentUser: defaultUser });

export function AuthProvider({ children }) {
  const { currentUser } = useSharedData();
  const value = useMemo(() => ({ currentUser: currentUser || defaultUser }), [currentUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

export function canViewEngineeringPerformance(user) {
  return engineeringDashboardRoles.includes(user?.role);
}
