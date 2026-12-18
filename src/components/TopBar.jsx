import { Bell, Menu, UserCheck } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

export default function TopBar({
  pageTitle,
  darkMode,
  onToggleDarkMode,
  unreadCount,
  onOpenNotifications,
  onOpenMobileMenu,
  activeUserLabel,
}) {
  return (
    <header className="no-print sticky top-0 z-30 px-4 sm:px-6 pt-4 pb-2 bg-[#F8FAFC]/90 dark:bg-[#0B1220]/90 backdrop-blur-sm">
      <div className="solid-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-[#0F172A] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-white truncate">
              {pageTitle}
            </h1>
            <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
              Booy Barangay Health Center • Tagbilaran City, Bohol
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Active User Indicator */}
          <div className="hidden xl:flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
            <UserCheck className="w-3.5 h-3.5 text-[#14B8A6]" />
            <span className="font-semibold text-[#0F172A] dark:text-slate-200">
              {activeUserLabel}
            </span>
          </div>

          <ThemeToggle darkMode={darkMode} onToggle={onToggleDarkMode} />

          {/* Notification Bell */}
          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            aria-label="Open notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
