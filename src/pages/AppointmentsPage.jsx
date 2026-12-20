import { useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, Filter, RotateCcw, Search } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import AppointmentsCalendar from '../components/AppointmentsCalendar';
import { calendarRange } from '../utils/appointmentCalendar';
import useServiceQuery from '../hooks/useServiceQuery';
import { getAppointments } from '../services/appointmentService';
import {
  APPOINTMENT_STATUSES,
  PUROKS,
  RISK_LEVELS,
  SERVICES,
  TODAY_ISO,
} from '../data/mockData';

export default function AppointmentsPage({
  onUpdateStatus,
  onOpenPatientRecord,
  onOpenAssistedModal,
}) {
  const [search, setSearch] = useState('');
  const [purokFilter, setPurokFilter] = useState('All');
  const [serviceFilter, setServiceFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [riskFilter, setRiskFilter] = useState('All');

  const [dateFilter, setDateFilter] = useState(TODAY_ISO);
  const [view, setView] = useState('Calendar');
  const [calendarMode, setCalendarMode] = useState('Week');
  const [calendarDate, setCalendarDate] = useState(TODAY_ISO);
  const range = calendarRange(calendarDate, calendarMode);
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const query = useServiceQuery(getAppointments, {
    search, purok: purokFilter, service: serviceFilter, status: statusFilter,
    risk: riskFilter,
    ...(view === 'Table' ? { date: dateFilter, page, pageSize }
      : { startDate: range.start, endDate: range.end }),
  });
  const appointments = query.data?.items || [];
  const total = query.data?.total || 0;
  const currentPage = query.data?.page || 1;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const firstRow = total ? (currentPage - 1) * pageSize + 1 : 0;
  const lastRow = firstRow ? firstRow + appointments.length - 1 : 0;
  const changeFilter = (setter, value) => {
    setter(value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setPurokFilter('All');
    setServiceFilter('All');
    setStatusFilter('All');
    setRiskFilter('All');
    setDateFilter(TODAY_ISO);
    setCalendarDate(TODAY_ISO);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">Manage clinic visits and attendance across Puroks 1–7.</p>
        <div className="appointment-period-toggle" aria-label="Appointments view">
          {['Calendar', 'Table'].map((option) => <button type="button" key={option} aria-pressed={view === option}
            onClick={() => setView(option)}>{option} view</button>)}
        </div>
      </div>
      {/* Search & Multi-Filter Solid Card */}
      <section className="solid-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#2563EB]" />
            <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
              Search & Filter Appointments
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#64748B] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
            {view === 'Table' && <button
              type="button"
              onClick={onOpenAssistedModal}
              className="min-h-[44px] px-4 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-2"
            >
              <CalendarPlus className="w-4 h-4" />
              New / Assisted Booking
            </button>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-1">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => changeFilter(setSearch, e.target.value)}
              aria-label="Search appointments"
              placeholder="Search name, ID, phone..."
              className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <select
            aria-label="Filter by Purok"
            value={purokFilter}
            onChange={(e) => changeFilter(setPurokFilter, e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-[#0F172A] dark:text-white"
          >
            <option value="All">All Puroks (1–7)</option>
            {PUROKS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Service"
            value={serviceFilter}
            onChange={(e) => changeFilter(setServiceFilter, e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-[#0F172A] dark:text-white"
          >
            <option value="All">All Services</option>
            {SERVICES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Status"
            value={statusFilter}
            onChange={(e) => changeFilter(setStatusFilter, e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-[#0F172A] dark:text-white"
          >
            <option value="All">All Statuses</option>
            {APPOINTMENT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Risk Flag"
            value={riskFilter}
            onChange={(e) => changeFilter(setRiskFilter, e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-[#0F172A] dark:text-white"
          >
            <option value="All">All Risk Flags</option>
            {RISK_LEVELS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        {view === 'Table' && <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
            Appointment date (clear for all dates)
            <input type="date" aria-label="Filter by date" value={dateFilter}
              onChange={(e) => changeFilter(setDateFilter, e.target.value)}
              className="block mt-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-[#0F172A] dark:text-white" />
          </label>
          <button type="button" onClick={() => changeFilter(setDateFilter, '')}
            className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">
            All dates
          </button>
          <button type="button" onClick={() => changeFilter(setDateFilter, TODAY_ISO)}
            className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">
            Today
          </button>
        </div>}
      </section>

      {/* Solid High-Contrast Table */}
      {view === 'Calendar' && <AppointmentsCalendar appointments={appointments} mode={calendarMode} anchor={calendarDate}
        onModeChange={setCalendarMode} onAnchorChange={setCalendarDate} onOpenAssistedModal={onOpenAssistedModal}
        onOpenPatientRecord={onOpenPatientRecord} onUpdateStatus={onUpdateStatus}
        loading={query.loading} error={query.error} onRetry={query.retry} />}
      {view === 'Table' && <section className="solid-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <p className="text-sm font-bold text-[#0F172A] dark:text-white">
            Showing {firstRow}–{lastRow} of {total} appointments
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Click a resident name to view scheduling record
          </p>
        </div>

        {query.error && (
          <div role="alert" className="px-5 py-3 text-sm text-[#DC2626]">
            {query.error.message} <button type="button" onClick={query.retry} className="underline min-h-[44px]">Try again</button>
          </div>
        )}
        <div className="overflow-x-auto" aria-busy={query.loading}>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/70 text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                <th className="py-3.5 px-4">ID & Schedule</th>
                <th className="py-3.5 px-4">Resident</th>
                <th className="py-3.5 px-4">Purok</th>
                <th className="py-3.5 px-4">Service</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">No-Show Ref.</th>
                <th className="py-3.5 px-4">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {appointments.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-sm text-[#64748B]">
                    {query.loading ? 'Loading appointments…' : 'No appointments match your current filters.'}
                  </td>
                </tr>
              ) : (
                appointments.map((apt) => (
                  <tr
                    key={apt.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="text-xs font-bold text-[#0F172A] dark:text-white">
                        {apt.id}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">
                        {apt.date} • {apt.timeSlot}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => onOpenPatientRecord(apt.patientId)}
                        className="font-bold text-[#2563EB] dark:text-blue-400 hover:underline text-left"
                      >
                        {apt.patientName}
                      </button>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">
                        {apt.age} yrs • {apt.gender} • {apt.contact}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                      {apt.purok}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs text-[#0F172A] dark:text-slate-200">
                      {apt.service}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge label={apt.status} size="xs" />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge label={apt.riskFlag} size="xs" />
                        {apt.isColdStart && (
                          <StatusBadge label="New Patient (Cold-Start)" size="xs" />
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <select
                        aria-label={`Change status for ${apt.patientName}`}
                        value={apt.status}
                        onChange={(e) => onUpdateStatus(apt, e.target.value)}
                        className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      >
                        {APPOINTMENT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <nav aria-label="Appointments pagination" className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#64748B] dark:text-slate-400" aria-live="polite">
            Page {currentPage} of {pageCount} · 15 rows per page
          </p>
          <div className="flex gap-2">
            <button type="button" aria-label="Previous page" disabled={query.loading || currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
              className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1">
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>
            <button type="button" aria-label="Next page" disabled={query.loading || currentPage >= pageCount}
              onClick={() => setPage(currentPage + 1)}
              className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1">
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </nav>
      </section>}
    </div>
  );
}
