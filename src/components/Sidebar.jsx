import {
  BarChart3,
  CalendarRange,
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Users,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import PrivacyNotice from './PrivacyNotice';
import { STAFF_PAGES } from '../routes/navigation';
import { hasPermission } from '../auth/permissions';
import BooyLogo from './BooyLogo';

const STAFF_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'appointments', label: 'Appointments', icon: ClipboardList },
  { id: 'patients', label: 'Patient Records', icon: Users },
  { id: 'schedule', label: 'Schedule & Capacity', icon: CalendarRange },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'audit', label: 'Audit Trail', icon: History },
];

export default function Sidebar({
  role,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) {
  const content = (
    <div className="flex flex-col h-full p-4 overflow-y-auto">
      <div className="flex items-center justify-between px-2 py-2 mb-6">
        <BooyLogo compact subtitle="Staff Scheduling Portal" />
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:bg-slate-200/60 dark:hover:bg-slate-800"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1.5" aria-label="Primary navigation">
        <p className="mx-3 mb-3 inline-flex rounded-lg border border-[#14B8A6]/30 bg-[#14B8A6]/10 px-3 py-2 text-xs font-bold text-[#0F766E] dark:text-teal-300">
          {role} Workspace
        </p>
        {STAFF_NAV.filter((item) => hasPermission(role, item.id)).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={STAFF_PAGES[item.id].path}
              end={item.id === 'dashboard'}
              onClick={onCloseMobile}
              className={({ isActive }) => `w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                isActive
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-[#0F172A] dark:text-slate-200 hover:bg-white/80 dark:hover:bg-slate-800/70'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-4 pt-4 border-t border-slate-200/80 dark:border-slate-700/70 space-y-3">
        <PrivacyNotice compact />

        <button
          type="button"
          onClick={onLogout}
          className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-xs font-semibold text-[#64748B] dark:text-slate-300 hover:text-[#DC2626] hover:border-[#DC2626]/30 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop glassmorphic sidebar */}
      <aside className="no-print hidden lg:block w-68 shrink-0 p-4 pr-0">
        <div className="glass-panel rounded-2xl h-[calc(100vh-2rem)] sticky top-4 shadow-sm">
          {content}
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-40 lg:hidden bg-slate-950/40 backdrop-blur-xs"
          onClick={onCloseMobile}
        >
          <aside
            className="glass-panel w-72 h-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
