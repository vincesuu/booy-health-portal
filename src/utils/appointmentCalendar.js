import { addDays, localDate } from './date.js';

export function calendarRange(anchor, mode) {
  if (mode === 'Day') return { start: anchor, end: anchor };
  const date = new Date(`${anchor}T12:00:00`);
  if (mode === 'Month') {
    return {
      start: localDate(new Date(date.getFullYear(), date.getMonth(), 1, 12)),
      end: localDate(new Date(date.getFullYear(), date.getMonth() + 1, 0, 12)),
    };
  }
  const start = addDays(anchor, -date.getDay());
  return { start, end: addDays(start, 6) };
}

export function shiftCalendar(anchor, mode, direction) {
  if (mode !== 'Month') return addDays(anchor, direction * (mode === 'Week' ? 7 : 1));
  const date = new Date(`${anchor}T12:00:00`);
  // Navigate from the first so Jan 31 cannot overflow February.
  return localDate(new Date(date.getFullYear(), date.getMonth() + direction, 1, 12));
}

export function daysBetween(start, end) {
  const days = [];
  for (let day = start; day <= end; day = addDays(day, 1)) days.push(day);
  return days;
}

export function slotMinutes(slot) {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/.exec(slot);
  if (!match) return null;
  return (Number(match[1]) % 12 + (match[3] === 'PM' ? 12 : 0)) * 60 + Number(match[2]);
}

export function slotRange(slot) {
  const minutes = slotMinutes(slot);
  if (minutes === null) return slot;
  const end = minutes + 30;
  return `${slot} – ${String(Math.floor(end / 60) % 12 || 12).padStart(2, '0')}:${String(end % 60).padStart(2, '0')} ${end >= 720 ? 'PM' : 'AM'}`;
}

export function appointmentSummary(appointments) {
  return [appointments.length,
    appointments.filter((a) => a.status === 'Requested').length,
    appointments.filter((a) => a.status === 'Completed').length,
    appointments.filter((a) => ['Cancelled', 'No-Show'].includes(a.status)).length];
}

// Existing Purok coverage identifies the responsible BHW; no assignment is invented or stored.
export function purokBhw(purok, staff) {
  const number = Number(purok.match(/\d+/)?.[0]);
  return staff.find((member) => {
    const bounds = member.purok_assigned.match(/\d+/g)?.map(Number);
    return member.role === 'BHW' && bounds && number >= bounds[0] && number <= (bounds[1] || bounds[0]);
  })?.name || 'BHW desk';
}
