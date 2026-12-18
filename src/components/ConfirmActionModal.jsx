import { AlertTriangle, X } from 'lucide-react';

const ACTION_COPY = {
  Rejected: {
    title: 'Confirm Appointment Rejection',
    description:
      'Rejecting this request will release the slot back to the Barangay Booy daily queue. The resident will see the Rejected status on their tracker.',
    confirmLabel: 'Confirm Reject',
  },
  Cancelled: {
    title: 'Confirm Appointment Cancellation',
    description:
      'Cancelling this appointment frees up the time slot for another Barangay Booy resident. This action is recorded in the scheduling audit trail.',
    confirmLabel: 'Confirm Cancel',
  },
  'No-Show': {
    title: 'Mark Resident as No-Show',
    description:
      'Marking this appointment as No-Show increments the resident’s prior no-show count for scheduling reference only.',
    confirmLabel: 'Mark as No-Show',
  },
};

export default function ConfirmActionModal({ pendingAction, confirmation, onConfirm, onCancel, busy = false }) {
  if (!pendingAction && !confirmation) return null;

  const { appointment, nextStatus } = pendingAction || {};
  const copy = confirmation || ACTION_COPY[nextStatus] || {
    title: `Confirm ${nextStatus}`,
    description: 'Are you sure you want to update this appointment status?',
    confirmLabel: `Confirm ${nextStatus}`,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-action-title"
    >
      <div className="glass-panel w-full max-w-md rounded-2xl p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#DC2626]/12 text-[#DC2626] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="confirm-action-title"
                className="text-base font-bold text-[#0F172A] dark:text-white"
              >
                {copy.title}
              </h3>
              {appointment && <p className="text-xs text-[#64748B] dark:text-slate-400">
                {appointment.id} • {appointment.date} at {appointment.timeSlot}
              </p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition"
            aria-label="Close confirmation dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/70 p-3.5 text-sm">
          <p className="font-semibold text-[#0F172A] dark:text-white">
            {confirmation?.summary || `${appointment.patientName} (${appointment.purok})`}
          </p>
          {appointment && <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            Service: {appointment.service}
          </p>}
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#64748B] dark:text-slate-300">
          {copy.description}
        </p>

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            {confirmation ? 'Keep Record' : 'Keep Current Status'}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#DC2626] hover:bg-red-700 text-sm font-semibold text-white shadow-sm transition"
          >
            {busy ? 'Saving…' : copy.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
