import { useMemo, useState } from 'react';
import {
  BellRing,
  CalendarCheck,
  CalendarPlus,
  Check,
  CheckCircle2,
  ClipboardList,
  Footprints,
  History,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatusBadge from '../components/StatusBadge';
import { APPOINTMENT_STATUSES, PUROKS, TODAY_ISO } from '../data/mockData';

export default function DashboardPage({
  appointments,
  auditLog,
  todayTotalCapacity,
  onUpdateStatus,
  onMarkReminded,
  onOpenAssistedModal,
  onPostUnavailability,
  onOpenPatientRecord,
  darkMode,
  canViewAudit = false,
}) {
  const [queueFilter, setQueueFilter] = useState('All');

  const todaysAppointments = useMemo(
    () => appointments.filter((a) => a.date === TODAY_ISO),
    [appointments]
  );

  const activeSlotsFilled = useMemo(
    () =>
      todaysAppointments.filter(
        (a) => a.status !== 'Cancelled' && a.status !== 'Rejected'
      ).length,
    [todaysAppointments]
  );

  const stats = useMemo(() => {
    const completed = todaysAppointments.filter((a) => a.status === 'Completed').length;
    const highRiskRef = todaysAppointments.filter(
      (a) => a.riskFlag === 'High Risk' && a.status !== 'Cancelled' && a.status !== 'Rejected'
    ).length;
    const walkIns = todaysAppointments.filter((a) => a.status === 'Walk-in').length;
    return {
      bookingsToday: todaysAppointments.length,
      completed,
      highRiskRef,
      walkIns,
    };
  }, [todaysAppointments]);

  const filteredQueue = useMemo(() => {
    if (queueFilter === 'All') return todaysAppointments;
    return todaysAppointments.filter((a) => a.status === queueFilter);
  }, [todaysAppointments, queueFilter]);

  const riskAlerts = useMemo(
    () =>
      todaysAppointments.filter(
        (a) =>
          (a.riskFlag === 'High Risk' || a.isColdStart) &&
          a.status !== 'Completed' &&
          a.status !== 'Cancelled' &&
          a.status !== 'Rejected'
      ),
    [todaysAppointments]
  );

  const purokChartData = useMemo(() => {
    return PUROKS.map((purok) => {
      const list = appointments.filter((a) => a.purok === purok);
      return {
        purok: purok.replace('Purok ', 'P'),
        fullPurok: purok,
        Appointments: list.length,
        HighRisk: list.filter((a) => a.riskFlag === 'High Risk').length,
        NoShow: list.filter((a) => a.status === 'No-Show').length,
      };
    });
  }, [appointments]);

  const capacityPercent = Math.min(
    100,
    Math.round((activeSlotsFilled / Math.max(1, todayTotalCapacity)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Print-Only Header */}
      <div className="hidden print-only border-b border-slate-300 pb-4 mb-4">
        <h2 className="text-xl font-bold text-[#0F172A]">
          Booy Barangay Health Center — Daily Appointment Schedule ({TODAY_ISO})
        </h2>
        <p className="text-xs text-[#64748B]">
          Tagbilaran City, Bohol • Capacity: {activeSlotsFilled} / {todayTotalCapacity} slots filled
        </p>
      </div>

      {/* 12-Column Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Stat Card 1: Bookings Today */}
        <div className="workspace-stat-card lg:col-span-3 solid-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
              Bookings Today
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-[#0F172A] dark:text-white">
            {stats.bookingsToday}
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            Across Puroks 1–7 today
          </p>
        </div>

        {/* Stat Card 2: Completed */}
        <div className="workspace-stat-card lg:col-span-3 solid-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
              Completed
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#16A34A]/10 text-[#16A34A] flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-[#16A34A]">
            {stats.completed}
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            Verified attended today
          </p>
        </div>

        {/* Stat Card 3: High-Risk No-Shows (Reference) */}
        <div className="workspace-stat-card lg:col-span-3 solid-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
              High-Risk No-Shows (Ref.)
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#DC2626]/10 text-[#DC2626] flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-[#DC2626]">
            {stats.highRiskRef}
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            Reference flags needing reminder
          </p>
        </div>

        {/* Stat Card 4: Walk-ins Added */}
        <div className="workspace-stat-card lg:col-span-3 solid-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
              Walk-ins Added
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#14B8A6]/12 text-[#14B8A6] flex items-center justify-center">
              <Footprints className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-[#0F172A] dark:text-white">
            {stats.walkIns}
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            Assisted desk arrivals today
          </p>
        </div>

        {/* Today's Appointments Queue (8 cols) */}
        <section className="lg:col-span-8 solid-card p-5 sm:p-6 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-[#2563EB]" />
                <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
                  Today’s Appointments Queue
                </h2>
              </div>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
                One-click status updates • Reject, Cancel, and No-Show require confirmation
              </p>
            </div>

            {/* Daily Capacity Counter */}
            <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2 min-w-[200px]">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#64748B] dark:text-slate-400">Daily Capacity</span>
                <span className="text-[#2563EB] dark:text-blue-400">
                  {activeSlotsFilled} / {todayTotalCapacity} slots filled
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#14B8A6] transition-all"
                  style={{ width: `${capacityPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="no-print flex flex-wrap gap-2 py-3">
            {['All', ...APPOINTMENT_STATUSES].map((status) => {
              const active = queueFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setQueueFilter(status)}
                  className={`min-h-[36px] px-3 rounded-full text-xs font-semibold border transition ${
                    active
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-white dark:bg-slate-900 text-[#64748B] dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>

          {/* Queue List */}
          <div className="space-y-3 mt-1">
            {filteredQueue.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-[#64748B] dark:text-slate-400">
                No appointments match the “{queueFilter}” filter today.
              </div>
            ) : (
              filteredQueue.map((apt) => (
                <div
                  key={apt.id}
                  data-service={apt.service}
                  data-workspace-card="appointment"
                  className="print-break-avoid rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC]/70 dark:bg-slate-900/60 p-4 flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#2563EB] bg-[#2563EB]/10 px-2 py-0.5 rounded-md">
                          {apt.timeSlot}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenPatientRecord(apt.patientId)}
                          className="text-sm font-bold text-[#0F172A] dark:text-white hover:text-[#2563EB] hover:underline text-left"
                        >
                          {apt.patientName}
                        </button>
                        <span className="text-xs text-[#64748B] dark:text-slate-400">
                          • {apt.purok} • {apt.service}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
                        ID: {apt.id} • Source: {apt.bookingSource} • Last updated by {apt.updatedBy} ({apt.updatedAt})
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge label={apt.status} size="xs" />
                      <StatusBadge label={apt.riskFlag} size="xs" />
                      {apt.isColdStart && (
                        <StatusBadge label="New Patient (Cold-Start)" size="xs" />
                      )}
                    </div>
                  </div>

                  {/* One-click Status Buttons */}
                  <div className="no-print flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                    <span className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400 mr-1">
                      Set status:
                    </span>
                    {APPOINTMENT_STATUSES.map((nextStatus) => {
                      const isCurrent = apt.status === nextStatus;
                      return (
                        <button
                          key={nextStatus}
                          type="button"
                          disabled={isCurrent}
                          onClick={() => onUpdateStatus(apt, nextStatus)}
                          className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                            isCurrent
                              ? 'bg-[#0F172A] text-white border-[#0F172A] dark:bg-slate-200 dark:text-slate-900 dark:border-slate-200 cursor-default'
                              : 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#2563EB] hover:text-[#2563EB]'
                          }`}
                        >
                          {nextStatus}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* High-Risk No-Show Reference Alerts (4 cols) */}
        <section className="lg:col-span-4 solid-card p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <BellRing className="w-5 h-5 text-[#DC2626]" />
                <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
                  No-Show Reference Alerts
                </h2>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#DC2626]/10 text-[#DC2626]">
                {riskAlerts.length} active
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {riskAlerts.length === 0 ? (
                <p className="text-sm text-[#64748B] dark:text-slate-400 py-6 text-center">
                  All high-risk and first-time patients have been resolved for today.
                </p>
              ) : (
                riskAlerts.map((apt) => (
                  <div
                    key={apt.id}
                    data-service={apt.service}
                    data-workspace-card="appointment"
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/70 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <button
                          type="button"
                          onClick={() => onOpenPatientRecord(apt.patientId)}
                          className="text-sm font-bold text-[#0F172A] dark:text-white hover:text-[#2563EB] hover:underline text-left"
                        >
                          {apt.patientName}
                        </button>
                        <p className="text-xs text-[#64748B] dark:text-slate-400">
                          {apt.purok} • {apt.timeSlot} • {apt.service}
                        </p>
                      </div>
                      <StatusBadge label={apt.riskFlag} size="xs" />
                    </div>

                    {apt.isColdStart && (
                      <div>
                        <StatusBadge
                          label="Low Confidence / First-Time Patient"
                          size="xs"
                        />
                      </div>
                    )}

                    <div className="no-print flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                        Contact: {apt.contact}
                      </span>
                      <button
                        type="button"
                        onClick={() => onMarkReminded(apt.id)}
                        disabled={apt.reminded}
                        className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                          apt.reminded
                            ? 'bg-[#16A34A]/12 text-[#16A34A] border border-[#16A34A]/25 cursor-default'
                            : 'bg-[#2563EB] hover:bg-blue-700 text-white'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{apt.reminded ? 'Reminded' : 'Mark Reminded'}</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <p className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-[11px] font-medium text-[#64748B] dark:text-slate-400 italic">
            Reference only — staff make final scheduling decisions.
          </p>
        </section>

        {/* Purok 1–7 Appointments & Risk Bar Chart (7 cols) */}
        <section className="lg:col-span-7 solid-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
                Purok 1–7 Appointments & Risk Overview
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Scheduled volume alongside high-risk reference flags and recorded no-shows
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={purokChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={darkMode ? '#1E293B' : '#E2E8F0'}
                />
                <XAxis
                  dataKey="purok"
                  tick={{ fill: darkMode ? '#94A3B8' : '#64748B', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: darkMode ? '#94A3B8' : '#64748B', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: darkMode ? '#111827' : '#FFFFFF',
                    borderColor: darkMode ? '#334155' : '#E2E8F0',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Appointments" fill="#2563EB" radius={[6, 6, 0, 0]} />
                <Bar dataKey="HighRisk" name="High-Risk (Ref.)" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                <Bar dataKey="NoShow" name="No-Show" fill="#DC2626" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Quick Actions & Recent Audit Trail (5 cols) */}
        <section className="lg:col-span-5 solid-card p-5 sm:p-6 flex flex-col gap-5">
          <div className="no-print">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
              Quick Staff Actions
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              Desk support for residents without phones or internet
            </p>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onOpenAssistedModal}
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-xs transition"
              >
                <CalendarPlus className="w-4 h-4 shrink-0" />
                <span>Assisted / Walk-in Booking</span>
              </button>
              <button type="button" className="portal-secondary text-red-600 dark:text-red-400"
                onClick={() => onPostUnavailability({ urgent: true })}>
                Post Urgent Unavailability
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[#0F172A] dark:text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition"
              >
                <Printer className="w-4 h-4 shrink-0 text-[#14B8A6]" />
                <span>Print Daily Schedule</span>
              </button>
            </div>
          </div>

          {canViewAudit && <div className="flex-1">
            <div className="flex items-center gap-2 mb-3">
              <History className="w-4 h-4 text-[#14B8A6]" />
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                Recent Audit Trail
              </h3>
            </div>
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {auditLog.slice(0, 8).map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0F172A] dark:text-white truncate">
                      {entry.actor}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                      {entry.action} • {entry.target}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <StatusBadge label={entry.status} size="xs" />
                    <p className="text-[11px] text-[#64748B] dark:text-slate-500">
                      {entry.timestamp}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>}
        </section>
      </div>
    </div>
  );
}
