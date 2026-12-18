import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { PUROKS } from '../data/mockData';

export default function PatientRecordsPage({
  patients,
  appointments,
  selectedPatientId,
  onSelectPatient,
  onAddResident,
}) {
  const [search, setSearch] = useState('');
  const [purokFilter, setPurokFilter] = useState('All');
  const [activeTab, setActiveTab] = useState('overview');

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      if (purokFilter !== 'All' && p.purok !== purokFilter) return false;
      if (q) {
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.contact.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [patients, search, purokFilter]);

  const activePatient = useMemo(
    () =>
      patients.find((p) => p.id === selectedPatientId) ||
      filteredPatients[0] ||
      patients[0],
    [patients, selectedPatientId, filteredPatients]
  );

  const patientAppointments = useMemo(() => {
    if (!activePatient) return [];
    return appointments
      .filter((a) => a.patientId === activePatient.id)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [appointments, activePatient]);

  const computedNoShowCount = useMemo(() => {
    if (!activePatient) return 0;
    const liveNoShows = patientAppointments.filter((a) => a.status === 'No-Show').length;
    return Math.max(activePatient.priorNoShowCount, liveNoShows);
  }, [activePatient, patientAppointments]);

  const attendanceRate = useMemo(() => {
    if (!patientAppointments.length) return 'N/A (First-Time)';
    const resolved = patientAppointments.filter(
      (a) => a.status === 'Completed' || a.status === 'No-Show' || a.status === 'Walk-in'
    );
    if (!resolved.length) return 'Pending first visit';
    const attended = resolved.filter(
      (a) => a.status === 'Completed' || a.status === 'Walk-in'
    ).length;
    return `${Math.round((attended / resolved.length) * 100)}%`;
  }, [patientAppointments]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Resident Directory (4 cols) */}
      <aside className="lg:col-span-4 solid-card p-5 flex flex-col gap-4">
        <button type="button" onClick={onAddResident}
          className="min-h-[44px] px-3 rounded-xl bg-[#2563EB] text-white text-xs font-bold">
          Add Resident / Assisted Booking
        </button>
        <div>
          <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
            Resident Directory
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Scheduling records only (Puroks 1–7)
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search resident name..."
              className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <select
            aria-label="Filter directory by Purok"
            value={purokFilter}
            onChange={(e) => setPurokFilter(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-[#0F172A] dark:text-white"
          >
            <option value="All">All Puroks</option>
            {PUROKS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
          {filteredPatients.map((p) => {
            const selected = activePatient?.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPatient(p.id)}
                className={`w-full min-h-[56px] text-left rounded-xl p-3 border transition flex items-center justify-between gap-2 ${
                  selected
                    ? 'border-[#2563EB] bg-[#2563EB]/10'
                    : 'border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 hover:border-slate-300'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F172A] dark:text-white truncate">
                    {p.fullName}
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    {p.purok} • {p.age} yrs • {p.gender}
                  </p>
                </div>
                {p.priorNoShowCount >= 2 ? (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#DC2626]/10 text-[#DC2626] shrink-0">
                    {p.priorNoShowCount} No-Shows
                  </span>
                ) : p.isFirstTime ? (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F59E0B]/15 text-[#B45309] dark:text-amber-400 shrink-0">
                    New
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Scheduling-Only Record Detail (8 cols) */}
      <section className="lg:col-span-8 solid-card p-5 sm:p-6">
        {activePatient ? (
          <div className="space-y-6">
            {/* Patient Header Card */}
            <div className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#2563EB]/12 text-[#2563EB] flex items-center justify-center shrink-0">
                    <User className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-extrabold text-[#0F172A] dark:text-white">
                        {activePatient.fullName}
                      </h2>
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-800 text-[#64748B] dark:text-slate-300">
                        {activePatient.id}
                      </span>
                      {activePatient.isFirstTime && (
                        <StatusBadge label="New Patient (Cold-Start)" size="xs" />
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#64748B] dark:text-slate-400">
                      <span>
                        Age / Gender:{' '}
                        <strong className="text-[#0F172A] dark:text-slate-200">
                          {activePatient.age} yrs, {activePatient.gender}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#14B8A6]" />
                        <strong className="text-[#0F172A] dark:text-slate-200">
                          {activePatient.purok}, Brgy. Booy
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-[#2563EB]" />
                        <strong className="text-[#0F172A] dark:text-slate-200">
                          {activePatient.contact}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Prior No-Show Count Badge */}
                <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-center min-w-[140px]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                    Prior No-Show Count
                  </p>
                  <p
                    className={`text-2xl font-extrabold mt-0.5 ${
                      computedNoShowCount >= 2
                        ? 'text-[#DC2626]'
                        : computedNoShowCount === 1
                        ? 'text-[#F59E0B]'
                        : 'text-[#16A34A]'
                    }`}
                  >
                    {computedNoShowCount}
                  </p>
                </div>
              </div>
            </div>

            {/* Strictly Two Scheduling Tabs: Overview & Past Appointments */}
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`min-h-[44px] px-4 rounded-xl text-sm font-bold transition ${
                  activeTab === 'overview'
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`min-h-[44px] px-4 rounded-xl text-sm font-bold transition ${
                  activeTab === 'history'
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Past Appointments ({patientAppointments.length})
              </button>
            </div>

            {activeTab === 'overview' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                    Attendance & Scheduling Metrics
                  </p>
                  <div className="flex items-center justify-between text-sm pt-1">
                    <span className="text-[#64748B] dark:text-slate-400">
                      Total Tracked Bookings
                    </span>
                    <span className="font-bold text-[#0F172A] dark:text-white">
                      {patientAppointments.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#64748B] dark:text-slate-400">
                      Attendance Rate
                    </span>
                    <span className="font-bold text-[#14B8A6]">{attendanceRate}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#64748B] dark:text-slate-400">
                      Preferred Reminder Channel
                    </span>
                    <span className="font-bold text-[#0F172A] dark:text-white">
                      {activePatient.preferredReminder}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                    Consent & Scheduling Notes
                  </p>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#16A34A] pt-1">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>
                      RA 10173 Scheduling Consent: {activePatient.consentGiven ? 'Verified' : 'Pending'}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-slate-300 leading-relaxed pt-1">
                    {activePatient.schedulingNotes}
                  </p>
                </div>

                <div className="sm:col-span-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-2.5 text-xs text-[#64748B] dark:text-slate-400">
                  <AlertCircle className="w-4 h-4 text-[#2563EB] shrink-0" />
                  <span>
                    Scheduling-only record: clinical notes, diagnoses, prescriptions, and laboratory
                    files are intentionally excluded from BooyHealthPortal.
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {patientAppointments.length === 0 ? (
                  <p className="text-sm text-[#64748B] py-6 text-center">
                    No appointment history recorded yet.
                  </p>
                ) : (
                  patientAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-[#2563EB]" />
                          <span className="text-sm font-bold text-[#0F172A] dark:text-white">
                            {apt.date} • {apt.timeSlot}
                          </span>
                          <span className="text-xs text-[#64748B] dark:text-slate-400">
                            ({apt.id})
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
                          Service: <strong className="text-[#0F172A] dark:text-slate-200">{apt.service}</strong> • Source: {apt.bookingSource}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge label={apt.status} size="xs" />
                        <StatusBadge label={apt.riskFlag} size="xs" />
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
