import React from 'react';
import {
  Dashboard,
  Departments,
  DowntimeHistory,
  EngineeringPerformance,
  MachineAvailability,
  Machines,
  RecordDowntime,
  Reports,
  RootCauseAnalysis,
  Settings,
  SupervisorReview,
  Users
} from './pages/Pages.jsx';

export const mainRoutes = [
  { path: '/dashboard', label: 'Dashboard', element: <Dashboard /> },
  { path: '/machine-availability', label: 'Machine Availability', element: <MachineAvailability /> },
  {
    path: '/engineering-performance',
    label: 'Engineering Performance',
    element: <EngineeringPerformance />,
    permission: 'engineering-performance'
  },
  { path: '/record-downtime', label: 'Record Downtime', element: <RecordDowntime /> },
  { path: '/work-queue', label: 'Work Queue', element: <DowntimeHistory /> },
  { path: '/investigations', label: 'Investigations', element: <RootCauseAnalysis /> },
  { path: '/machines', label: 'Machines', element: <Machines /> },
  { path: '/reports', label: 'Reports', element: <Reports /> },
  { path: '/supervisor-review', label: 'Supervisor Review', element: <SupervisorReview />, hidden: true }
];

export const adminRoutes = [
  { path: '/users', label: 'Users', element: <Users />, permission: 'system-administrator' },
  { path: '/departments', label: 'Departments', element: <Departments />, permission: 'system-administrator' },
  { path: '/settings', label: 'Settings', element: <Settings />, permission: 'system-administrator' }
];

export const routes = [...mainRoutes, ...adminRoutes];
