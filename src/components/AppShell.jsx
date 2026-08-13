import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ClipboardList,
  Gauge,
  Home,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  Wrench,
  X
} from 'lucide-react';
import { adminRoutes, mainRoutes, routes } from '../routes.jsx';
import { canViewEngineeringPerformance, useAuth } from '../auth.jsx';

const icons = {
  Dashboard: Home,
  'Machine Availability': Gauge,
  'Engineering Performance': BarChart3,
  'Record Downtime': Plus,
  'Supervisor Review': ShieldCheck,
  'Work Queue': ClipboardList,
  Investigations: Search,
  Reports: BarChart3,
  Machines: Wrench,
  Departments: Building2,
  Users,
  Settings
};

function Sidebar({ isOpen, onClose, currentUser }) {
  return (
    <>
      <div
        className={`fixed inset-0 z-30 bg-factory-ink/50 transition-opacity lg:hidden ${
          isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-white/10 bg-factory-ink text-white transition-transform duration-300 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-24 items-center justify-between border-b border-white/10 px-5">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-factory-safety">
              AFNZ
            </div>
            <div className="mt-1 text-lg font-semibold leading-tight">
              Downtime Management System
            </div>
            <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              AFNZ Downtime Management System
            </div>
          </div>
          <button
            className="rounded-md p-2 text-white/80 hover:bg-white/10 lg:hidden"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {mainRoutes.filter((route) => !route.hidden && (route.permission !== 'engineering-performance' || canViewEngineeringPerformance(currentUser))).map(({ path, label }) => {
            const Icon = icons[label] ?? Gauge;
            return (
              <NavLink
                key={path}
                to={path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-factory-teal text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon size={18} />
                <span>{label}</span>
              </NavLink>
            );
          })}
          {currentUser.role === 'System Administrator' ? <div className="mt-5 border-t border-white/10 pt-4">
            <div className="flex items-center gap-3 px-3 pb-2 text-xs font-semibold uppercase tracking-[0.18em] text-factory-safety">
              <Settings size={15} />
              Administration
            </div>
            <div className="space-y-1">
              {adminRoutes.map(({ path, label }) => {
                const Icon = icons[label] ?? Settings;
                return (
                  <NavLink
                    key={path}
                    to={path}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `ml-4 flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? 'bg-factory-teal text-white shadow-sm'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <Icon size={17} />
                    <span>{label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div> : null}
        </nav>
      </aside>
    </>
  );
}

function TopNav({ onMenuClick }) {
  const location = useLocation();
  const { currentUser } = useAuth();
  const currentRoute = routes.find((route) => route.path === location.pathname);
  const pageTitle = currentRoute?.label
    ?? (location.pathname.startsWith('/machines/')
      ? 'Machine Profile'
      : location.pathname.startsWith('/downtime-case/')
        ? 'Downtime Case'
        : 'Dashboard');

  return (
    <header className="sticky top-0 z-20 border-b border-factory-line bg-white/90 backdrop-blur dark:border-slate-700 dark:bg-slate-900/90">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            className="rounded-md border border-factory-line p-2 text-factory-steel hover:bg-factory-panel dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
            onClick={onMenuClick}
            aria-label="Open navigation"
          >
            <Menu size={20} />
          </button>
          <div className="min-w-0">
            <div className="truncate text-lg font-semibold text-factory-ink dark:text-white">
              {pageTitle}
            </div>
            <div className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
              Manufacturing uptime, incidents, and corrective action workspace
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-md bg-factory-safety px-2 py-1 text-[11px] font-bold tracking-wide text-factory-ink">
            LIVE
          </span>
          <div className="hidden text-right md:block">
            <div className="text-xs font-semibold text-factory-ink dark:text-white">{currentUser.anonymous ? 'Plant Access' : currentUser.name}</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{currentUser.anonymous ? 'Operator reporting' : currentUser.role}</div>
          </div>
          <button
            className="rounded-md border border-factory-line p-2 text-factory-steel hover:bg-factory-panel dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            aria-label="Light mode ready"
            title="Light mode ready"
          >
            <Sun size={18} className="dark:hidden" />
            <Moon size={18} className="hidden dark:block" />
          </button>
        </div>
      </div>
    </header>
  );
}

export default function AppShell() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { currentUser } = useAuth();

  return (
    <div className="min-h-screen bg-[#eef3f3] text-factory-ink dark:bg-slate-950 dark:text-slate-100">
      <div className="flex min-h-screen">
        <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} currentUser={currentUser} />
        <div className="min-w-0 flex-1">
          <TopNav onMenuClick={() => setIsSidebarOpen(true)} />
          <main className="px-4 py-5 sm:px-6 lg:px-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
