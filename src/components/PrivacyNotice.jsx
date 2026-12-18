import { ShieldCheck } from 'lucide-react';

export default function PrivacyNotice({ compact = false }) {
  return (
    <div className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/80 ${compact ? 'p-3' : 'p-4'}`}>
      <div className="flex items-start gap-2 text-xs font-bold text-[#0F172A] dark:text-white">
        <ShieldCheck className="w-4 h-4 text-[#14B8A6] shrink-0" />
        <span>{compact ? 'RA 10173 · Scheduling Scope Only' : 'RA 10173 — Data Privacy Act of 2012 Notice'}</span>
      </div>
      <p className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
        {compact
          ? 'Personal details are used for appointments and attendance reminders. No clinical EMR records are stored.'
          : 'Personal contact and Purok information is used solely for Barangay Health Center appointment scheduling, queue management, and attendance reminders. No clinical diagnoses or medical records are stored in this portal.'}
      </p>
    </div>
  );
}
