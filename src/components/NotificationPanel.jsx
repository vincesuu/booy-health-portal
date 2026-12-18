import { AlertCircle, Bell, Check, X } from 'lucide-react';

export default function NotificationPanel({
  isOpen,
  onClose,
  notifications,
  onMarkAllRead,
  onSelectNotification,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-slate-950/20 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        className="glass-panel w-full max-w-sm h-full p-5 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
        aria-label="Notification panel"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-200/80 dark:border-slate-700/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#2563EB]/12 text-[#2563EB] flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                Scheduling Alerts
              </h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Booy Health Center Queue Updates
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition"
            aria-label="Close notifications"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-between py-3">
          <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
            {notifications.filter((n) => !n.read).length} unread updates
          </span>
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline min-h-[36px] px-2"
          >
            <Check className="w-3.5 h-3.5" />
            Mark all read
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {notifications.length === 0 ? (
            <div className="text-center py-12 text-sm text-[#64748B] dark:text-slate-400">
              No scheduling notifications right now.
            </div>
          ) : (
            notifications.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNotification(item)}
                className={`w-full text-left rounded-xl p-3.5 border transition ${
                  item.read
                    ? 'bg-white/60 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800'
                    : 'bg-white dark:bg-slate-900 border-[#2563EB]/30 shadow-xs'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      item.type === 'risk'
                        ? 'text-[#DC2626]'
                        : item.type === 'request'
                        ? 'text-[#F59E0B]'
                        : 'text-[#14B8A6]'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#0F172A] dark:text-white truncate">
                        {item.title}
                      </p>
                      {!item.read && (
                        <span className="w-2 h-2 rounded-full bg-[#2563EB] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1 leading-relaxed">
                      {item.message}
                    </p>
                    <p className="text-[11px] text-[#64748B] dark:text-slate-500 mt-1.5">
                      {item.time}
                    </p>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
