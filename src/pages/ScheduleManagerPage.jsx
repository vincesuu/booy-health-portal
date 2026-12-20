import { useMemo, useState } from 'react';
import { CalendarPlus, CalendarRange, Minus, Plus } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { SERVICES, TODAY_ISO } from '../data/mockData';

export default function ScheduleManagerPage({
  weekSchedule,
  appointments,
  onAdjustCapacity,
  onOpenAssistedModal,
  onPostUnavailability,
  onOpenPatientRecord,
  canAdjustCapacity = false,
}) {
  const [serviceFilter, setServiceFilter] = useState('All Services');

  const daySummaries = useMemo(() => {
    return weekSchedule.map((day) => {
      const dayAppointments = appointments.filter(
        (a) =>
          a.date === day.date &&
          (serviceFilter === 'All Services' || a.service === serviceFilter)
      );

      const activeBooked = dayAppointments.filter(
        (a) => a.status !== 'Cancelled' && a.status !== 'Rejected'
      ).length;

      const totalCapacity =
        serviceFilter === 'All Services'
          ? Object.values(day.capacityByService).reduce((sum, v) => sum + v, 0)
          : day.capacityByService[serviceFilter] || 0;

      const slotsLeft = Math.max(0, totalCapacity - activeBooked);
      const utilization = Math.min(
        100,
        Math.round((activeBooked / Math.max(1, totalCapacity)) * 100)
      );

      return {
        ...day,
        dayAppointments,
        activeBooked,
        totalCapacity,
        slotsLeft,
        utilization,
      };
    });
  }, [weekSchedule, appointments, serviceFilter]);

  return (
    <div className="space-y-6">
      {!canAdjustCapacity && <p className="text-sm text-[#64748B] dark:text-slate-400">
        View availability and book residents here. Only Admin can change maximum slot capacities.
      </p>}
      {/* Top Filter & Action Bar */}
      <section className="solid-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center">
            <CalendarRange className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
              Weekly Schedule & Slot Capacity Manager
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Filter by service and adjust daily clinic slot limits for Barangay Booy
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="portal-secondary" onClick={() => onPostUnavailability()}>
            Block Date / Post Unavailability Notice
          </button>
          <select
            aria-label="Filter week view by service"
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm font-semibold text-[#0F172A] dark:text-white"
          >
            <option value="All Services">All Services</option>
            {SERVICES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onOpenAssistedModal(TODAY_ISO)}
            className="min-h-[44px] px-4 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs transition"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>New / Assisted Appointment</span>
          </button>
        </div>
      </section>

      {/* Week Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {daySummaries.map((day) => {
          const isToday = day.date === TODAY_ISO;
          const targetServiceForControl =
            serviceFilter === 'All Services' ? 'General Consultation' : serviceFilter;

          return (
            <section
              key={day.date}
              className={`solid-card p-5 flex flex-col justify-between gap-4 ${
                isToday ? 'ring-2 ring-[#2563EB]/40' : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                        {day.dayLabel}
                      </h3>
                      {isToday && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#2563EB]/10 text-[#2563EB]">
                          Today
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                      {day.activeBooked} / {day.totalCapacity} slots booked •{' '}
                      <strong
                        className={
                          day.slotsLeft > 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                        }
                      >
                        {day.slotsLeft} left
                      </strong>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenAssistedModal(day.date)}
                    className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#2563EB] hover:bg-[#2563EB]/10 transition"
                  >
                    + Book
                  </button>
                </div>

                {/* Progress Bar */}
                <div className="mt-3 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      day.utilization >= 90 ? 'bg-[#F59E0B]' : 'bg-[#14B8A6]'
                    }`}
                    style={{ width: `${day.utilization}%` }}
                  />
                </div>

                {/* Slot Capacity Controls */}
                <div className="mt-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                      Capacity ({targetServiceForControl})
                    </p>
                    <p className="text-sm font-bold text-[#0F172A] dark:text-white">
                      {day.capacityByService[targetServiceForControl]} max slots
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!canAdjustCapacity}
                      title={!canAdjustCapacity ? 'Only Admin can adjust capacity' : undefined}
                      onClick={() =>
                        onAdjustCapacity(day.date, targetServiceForControl, -1)
                      }
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                      aria-label={`Decrease ${targetServiceForControl} capacity for ${day.dayLabel}`}
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={!canAdjustCapacity}
                      title={!canAdjustCapacity ? 'Only Admin can adjust capacity' : undefined}
                      onClick={() =>
                        onAdjustCapacity(day.date, targetServiceForControl, 1)
                      }
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                      aria-label={`Increase ${targetServiceForControl} capacity for ${day.dayLabel}`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Booked Slots List */}
                <div className="mt-4 space-y-2 max-h-52 overflow-y-auto pr-1">
                  {day.dayAppointments.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-slate-400 py-4 text-center">
                      No appointments scheduled for this filter.
                    </p>
                  ) : (
                    day.dayAppointments.map((apt) => (
                      <div
                        key={apt.id}
                        data-service={apt.service}
                        data-workspace-card="appointment"
                        className="rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenPatientRecord(apt.patientId)}
                            className="font-bold text-[#0F172A] dark:text-white hover:text-[#2563EB] hover:underline truncate block text-left"
                          >
                            {apt.timeSlot} — {apt.patientName}
                          </button>
                          <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                            {apt.purok} • {apt.service}
                          </p>
                        </div>
                        <StatusBadge label={apt.status} size="xs" />
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
