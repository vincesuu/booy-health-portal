import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Footprints,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  XCircle,
  CalendarClock,
  Megaphone,
  Scissors,
  Syringe,
} from 'lucide-react';

const STATUS_CONFIG = {
  'Free Tuli': { icon: Scissors, classes: 'bg-[#FFF0EF] text-[#942B38] border-[#E7A9AF] dark:bg-[#3F2029] dark:text-[#FFD5DB] dark:border-[#945260]' },
  Vaccination: { icon: Syringe, classes: 'bg-[#EDF5FF] text-[#174DA3] border-[#AEC9ED] dark:bg-[#142F52] dark:text-[#D0E6FF] dark:border-[#4D7099]' },
  'Schedule Notice': { icon: CalendarClock, classes: 'bg-[#FFF7DF] text-[#80500C] border-[#D8BB7E] dark:bg-[#3D2E13] dark:text-[#FFE4AA] dark:border-[#917847]' },
  'General Advisory': { icon: Megaphone, classes: 'bg-[#EEF7F2] text-[#245D49] border-[#A6CBB9] dark:bg-[#1A352B] dark:text-[#D1F0E0] dark:border-[#527969]' },
  Completed: {
    icon: CheckCircle2,
    classes:
      'bg-[#16A34A]/10 text-[#16A34A] border-[#16A34A]/25 dark:bg-[#16A34A]/20 dark:text-green-400 dark:border-green-500/30',
  },
  'Low Risk': {
    icon: ShieldCheck,
    classes:
      'bg-[#16A34A]/10 text-[#16A34A] border-[#16A34A]/25 dark:bg-[#16A34A]/20 dark:text-green-400 dark:border-green-500/30',
  },
  Requested: {
    icon: Clock,
    classes:
      'bg-[#F59E0B]/12 text-[#B45309] border-[#F59E0B]/30 dark:bg-[#F59E0B]/20 dark:text-amber-400 dark:border-amber-500/30',
  },
  'Moderate Risk': {
    icon: AlertTriangle,
    classes:
      'bg-[#F59E0B]/12 text-[#B45309] border-[#F59E0B]/30 dark:bg-[#F59E0B]/20 dark:text-amber-400 dark:border-amber-500/30',
  },
  'New Patient (Cold-Start)': {
    icon: Sparkles,
    classes:
      'bg-[#F59E0B]/12 text-[#B45309] border-[#F59E0B]/30 dark:bg-[#F59E0B]/20 dark:text-amber-400 dark:border-amber-500/30',
  },
  'Low Confidence / First-Time Patient': {
    icon: Sparkles,
    classes:
      'bg-[#F59E0B]/12 text-[#B45309] border-[#F59E0B]/30 dark:bg-[#F59E0B]/20 dark:text-amber-400 dark:border-amber-500/30',
  },
  Rejected: {
    icon: XCircle,
    classes:
      'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/25 dark:bg-[#DC2626]/20 dark:text-red-400 dark:border-red-500/30',
  },
  'No-Show': {
    icon: Ban,
    classes:
      'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/25 dark:bg-[#DC2626]/20 dark:text-red-400 dark:border-red-500/30',
  },
  'High Risk': {
    icon: ShieldAlert,
    classes:
      'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/25 dark:bg-[#DC2626]/20 dark:text-red-400 dark:border-red-500/30',
  },
  Approved: {
    icon: ThumbsUp,
    classes:
      'bg-[#2563EB]/10 text-[#2563EB] border-[#2563EB]/25 dark:bg-[#2563EB]/20 dark:text-blue-400 dark:border-blue-500/30',
  },
  'Walk-in': {
    icon: Footprints,
    classes:
      'bg-[#2563EB]/10 text-[#2563EB] border-[#2563EB]/25 dark:bg-[#2563EB]/20 dark:text-blue-400 dark:border-blue-500/30',
  },
  Cancelled: {
    icon: XCircle,
    classes:
      'bg-[#64748B]/12 text-[#475569] border-[#64748B]/25 dark:bg-[#64748B]/25 dark:text-slate-300 dark:border-slate-600/40',
  },
};

export default function StatusBadge({ label, size = 'sm', displayLabel = label }) {
  const config = STATUS_CONFIG[label] || {
    icon: Clock,
    classes:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  };
  const Icon = config.icon;
  const sizeClasses =
    size === 'lg' ? 'px-3 py-2 text-base gap-2'
      : size === 'xs'
      ? 'px-2 py-0.5 text-[11px] gap-1'
      : 'px-2.5 py-1 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border whitespace-nowrap ${sizeClasses} ${config.classes}`}
    >
      <Icon className={size === 'lg' ? 'w-5 h-5 shrink-0' : size === 'xs' ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} aria-hidden="true" />
      <span>{displayLabel}</span>
    </span>
  );
}
