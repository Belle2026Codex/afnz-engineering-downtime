import React, { createContext, useContext, useMemo } from 'react';

const CURRENT_USER_KEY = 'afnz-current-user-v1';

export const engineeringDashboardRoles = [
  'CEO',
  'Engineering Manager',
  'System Administrator'
];

const defaultUser = {
  name: 'AFNZ System Administrator',
  role: 'System Administrator'
};

function readCurrentUser() {
  try {
    const stored = JSON.parse(localStorage.getItem(CURRENT_USER_KEY));
    return stored?.name && stored?.role ? stored : defaultUser;
  } catch {
    return defaultUser;
  }
}

const AuthContext = createContext({ currentUser: defaultUser });

export function AuthProvider({ children }) {
  const value = useMemo(() => ({ currentUser: readCurrentUser() }), []);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

export function canViewEngineeringPerformance(user) {
  return engineeringDashboardRoles.includes(user?.role);
}
