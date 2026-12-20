import { useEffect, useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, Plus, UserRound } from 'lucide-react';
import { APPOINTMENT_STATUSES, STAFF_MEMBERS, TIME_SLOTS } from '../data/mockData';
import { addDays, localDate } from '../utils/date';
import { appointmentSummary, calendarRange, daysBetween, purokBhw, shiftCalendar, slotMinutes, slotRange } from '../utils/appointmentCalendar';
import Modal from './Modal';
import StatusBadge from './StatusBadge';
import '../styles/appointments-calendar.css';

const readableDate = (date, options) => new Date(`${date}T12:00:00`).toLocaleDateString('en-US', options);

export default function AppointmentsCalendar({ appointments, mode, anchor, onModeChange, onAnchorChange,
  onOpenAssistedModal, onOpenPatientRecord, onUpdateStatus, loading, error, onRetry }) {
  const [now, setNow] = useState(() => new Date());
  const [selectedId, setSelectedId] = useState(null);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const today = localDate(now);
  const range = calendarRange(anchor, mode);
  const days = daysBetween(range.start, range.end);
  const selected = appointments.find((a) => a.id === selectedId);
  const summary = appointmentSummary(appointments);
  const calendarStart = addDays(range.start, -new Date(`${range.start}T12:00:00`).getDay());
  const calendarEnd = addDays(range.end, 6 - new Date(`${range.end}T12:00:00`).getDay());
  const monthDays = daysBetween(calendarStart, calendarEnd);
  const timeSlots = [...new Set([...TIME_SLOTS, ...appointments.map((a) => a.timeSlot)])]
    .sort((a, b) => (slotMinutes(a) ?? 0) - (slotMinutes(b) ?? 0));
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const rangeLabel = mode === 'Month' ? readableDate(anchor, { month: 'long', year: 'numeric' })
    : mode === 'Day' ? readableDate(anchor, { month: 'short', day: 'numeric', year: 'numeric' })
      : `${readableDate(range.start, { month: 'short', day: 'numeric' })} – ${readableDate(range.end, { month: 'short', day: 'numeric', year: 'numeric' })}`;

  const card = (appointment) => <button type="button" key={appointment.id}
    className="appointment-calendar-card" data-workspace-card="appointment" data-service={appointment.service}
    aria-label={`Open appointment for ${appointment.patientName}, ${appointment.date}, ${appointment.timeSlot}, ${appointment.status}`}
    onClick={() => setSelectedId(appointment.id)}>
    <span className="appointment-calendar-time">{slotRange(appointment.timeSlot)}</span>
    <strong>{appointment.patientName}</strong>
    <span>{appointment.service}</span>
    <span className="appointment-calendar-staff"><UserRound size={13} aria-hidden="true" />{purokBhw(appointment.purok, STAFF_MEMBERS)}</span>
    <StatusBadge label={appointment.status} size="xs" />
  </button>;

  return <>
    <section className="solid-card appointment-calendar-shell" aria-label="Appointments calendar">
      <div className="appointment-calendar-toolbar">
        <div><h2 className="text-xl font-bold">Appointments</h2>
          <p className="text-sm text-[#64748B] mt-1" aria-live="polite">{loading ? 'Loading appointments…' : `Showing ${appointments.length} appointments for this ${mode.toLowerCase()}`}</p>
        </div>
        <div className="appointment-calendar-controls">
          <div className="appointment-period-toggle" aria-label="Calendar period">
            {['Day', 'Week', 'Month'].map((period) => <button type="button" key={period} aria-pressed={mode === period}
              onClick={() => onModeChange(period)}>{period}</button>)}
          </div>
          <div className="appointment-date-navigation">
            <button type="button" aria-label={`Previous ${mode.toLowerCase()}`} onClick={() => onAnchorChange(shiftCalendar(anchor, mode, -1))}><ChevronLeft size={16} /></button>
            <label className="appointment-date-picker"><span>{rangeLabel}</span>
              <input type="date" aria-label="Calendar date" value={anchor} onChange={(e) => { if (e.target.value) onAnchorChange(e.target.value); }} />
            </label>
            <button type="button" aria-label={`Next ${mode.toLowerCase()}`} onClick={() => onAnchorChange(shiftCalendar(anchor, mode, 1))}><ChevronRight size={16} /></button>
          </div>
          <button type="button" className="portal-secondary" onClick={() => onAnchorChange(today)}>Today</button>
          <button type="button" className="portal-button gap-2" onClick={() => onOpenAssistedModal(anchor)}><CalendarPlus size={16} />Add appointment</button>
        </div>
      </div>
      <div className="appointment-calendar-stats">
        {['Total Appointments', 'Pending / Requested', 'Completed', 'Cancelled / No-Show'].map((label, index) => <div key={label}>
          <p>{label}</p><strong>{summary[index]}</strong><span className={`appointment-summary-pill appointment-summary-pill--${index}`}>{mode} view</span>
        </div>)}
      </div>
      {error && <p role="alert" className="text-red-600 p-4">{error.message} <button type="button" className="portal-secondary" onClick={onRetry}>Try again</button></p>}
      <p className="appointment-calendar-help">Select a card to update its status. Use + in an empty cell to book that date and time.</p>
      <div className="appointment-calendar-scroll" role="region" aria-label={`${mode} appointment schedule`} tabIndex={0} aria-busy={loading}>
        {mode === 'Month' ? <div className="appointment-month-grid">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <div className="appointment-day-heading" key={day}>{day}</div>)}
          {monthDays.map((date) => {
            const items = appointments.filter((a) => a.date === date);
            return <div key={date} className={`appointment-month-day ${date === today ? 'appointment-is-today' : ''} ${date < range.start || date > range.end ? 'appointment-outside-month' : ''}`}>
              <span className="appointment-month-number">{readableDate(date, { month: 'short', day: 'numeric' })}</span>
              {items.map(card)}
              {date >= range.start && date <= range.end && items.length === 0 && <button type="button" className="appointment-cell-add" aria-label={`Add appointment on ${date}`} onClick={() => onOpenAssistedModal(date, TIME_SLOTS[0])}><Plus size={18} /></button>}
            </div>;
          })}
        </div> : <table className={`appointment-time-grid ${mode === 'Day' ? 'appointment-time-grid--day' : ''}`}>
          <caption className="sr-only">{rangeLabel}. Appointments grouped by date and time slot.</caption>
          <thead><tr><th scope="col" className="appointment-time-label">{mode}</th>{days.map((date) => <th scope="col" key={date} className={date === today ? 'appointment-is-today' : ''} aria-current={date === today ? 'date' : undefined}>
            <span>{readableDate(date, { weekday: 'short' })}</span> <strong>{readableDate(date, { day: 'numeric' })}</strong>
          </th>)}</tr></thead>
          <tbody>{timeSlots.map((slot) => <tr key={slot}>
            <th scope="row" className="appointment-time-label">{slot}</th>
            {days.map((date) => {
              const items = appointments.filter((a) => a.date === date && a.timeSlot === slot);
              const startMinutes = slotMinutes(slot);
              const isNow = date === today && startMinutes !== null && currentMinutes >= startMinutes && currentMinutes < startMinutes + 30;
              return <td key={date} className={date === today ? 'appointment-is-today' : ''}>
                <div className="appointment-time-cell">
                  {items.map(card)}
                  {items.length === 0 && <button type="button" className="appointment-cell-add" aria-label={`Add appointment on ${date} at ${slot}`} onClick={() => onOpenAssistedModal(date, slot)}><Plus size={18} /></button>}
                  {isNow && <div className="appointment-current-time" style={{ top: `${(currentMinutes - startMinutes) / 30 * 100}%` }} aria-label={`Current time ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`}><span>{now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span></div>}
                </div>
              </td>;
            })}
          </tr>)}</tbody>
        </table>}
      </div>
      {!loading && !appointments.length && <p role="status" className="text-sm text-[#64748B] p-4">No appointments match this period and your filters. Empty cells are available for assisted booking.</p>}
    </section>
    {selected && <Modal title="Appointment actions" onClose={() => setSelectedId(null)}>
      <div className="space-y-4">
        <div><h3 className="text-lg font-bold">{selected.patientName}</h3><p className="text-sm">{selected.id} · {selected.date} · {slotRange(selected.timeSlot)}</p></div>
        <p className="text-sm">{selected.service} · {selected.purok}<br />Purok BHW: {purokBhw(selected.purok, STAFF_MEMBERS)}</p>
        <div className="flex gap-2 flex-wrap"><StatusBadge label={selected.status} /><StatusBadge label={selected.riskFlag} />{selected.isColdStart && <StatusBadge label="New Patient (Cold-Start)" size="xs" />}</div>
        {selected.unavailability_reason && <p role="alert" className="text-sm text-amber-700 dark:text-amber-200">Unavailable: {selected.unavailability_reason}</p>}
        <label className="portal-label">Update status<select className="portal-input" aria-label={`Change status for ${selected.patientName}`} value={selected.status} onChange={(e) => {
          const nextStatus = e.target.value;
          setSelectedId(null);
          onUpdateStatus(selected, nextStatus);
        }}>{APPOINTMENT_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
        <button type="button" className="portal-secondary" onClick={() => { setSelectedId(null); onOpenPatientRecord(selected.patientId); }}>View resident scheduling record</button>
      </div>
    </Modal>}
  </>;
}
