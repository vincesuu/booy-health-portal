import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle({ darkMode, onToggle, showLabel = false }) {
  return (
    <button type="button" onClick={onToggle}
      aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      title={darkMode ? 'Light Mode' : 'Dark Mode'}
      className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition">
      {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
      {showLabel && <span className="text-xs font-semibold">{darkMode ? 'Light Mode' : 'Dark Mode'}</span>}
    </button>
  );
}
