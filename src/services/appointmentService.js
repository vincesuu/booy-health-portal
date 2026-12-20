import { hasPermission } from '../auth/permissions.js';
import {
  APPOINTMENT_STATUSES,
  ANNOUNCEMENT_CATEGORIES,
  NOTICE_TYPES,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_UNAVAILABILITY_NOTICES,
  INITIAL_APPOINTMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_RESIDENTS,
  INITIAL_WEEK_SCHEDULE,
  PUROKS,
  SERVICES,
  STAFF_MEMBERS,
  TIME_SLOTS,
  TODAY_ISO,
  BOOKING_END_DATE,
  generateUpcomingSchedule,
} from '../data/mockData.js';

const DATA_KEY = 'booyhealth.mock-data.v1';
const STAFF_KEY = 'booyhealth.staff-session';
const RESIDENT_KEY = 'booyhealth.resident-session';
const THEME_KEY = 'booyhealth.theme';
const DEMO_PASSWORD = 'BooyPortal2026!';
const RELEASED_STATUSES = new Set(['Cancelled', 'Rejected']);
const listeners = new Set();
let database;
let revision = 0;

// This is the only storage boundary. Replace the async query/mutation bodies
// with fetch calls to Express; keep their arguments and return values intact.
function readStorage(kind, key) {
  try {
    return JSON.parse(globalThis[kind]?.getItem(key) || 'null');
  } catch {
    return null;
  }
}

function writeStorage(kind, key, value) {
  try {
    if (value === null) globalThis[kind]?.removeItem(key);
    else globalThis[kind]?.setItem(key, JSON.stringify(value));
  } catch {
    // The in-memory demo still works when browser storage is unavailable.
  }
}

function getDatabase() {
  if (!database) {
    const saved = readStorage('localStorage', DATA_KEY);
    database = saved?.version === 1 &&
      ['residents', 'appointments', 'audit_logs', 'schedule', 'notifications'].every(
        (table) => Array.isArray(saved[table])
      )
      ? saved
      : structuredClone({
          version: 1,
          residents: INITIAL_RESIDENTS,
          appointments: INITIAL_APPOINTMENTS,
          audit_logs: INITIAL_AUDIT_LOGS,
          schedule: INITIAL_WEEK_SCHEDULE,
          notifications: [],
        });
    // Add new collections without resetting existing demo bookings or sessions.
    database.announcements ??= structuredClone(INITIAL_ANNOUNCEMENTS);
    database.unavailability_notices ??= structuredClone(INITIAL_UNAVAILABILITY_NOTICES);
    database.notice_notifications ??= [];
    const schedule = new Map(database.schedule.map((day) => [day.date, day]));
    for (const day of generateUpcomingSchedule()) if (!schedule.has(day.date)) schedule.set(day.date, day);
    database.schedule = [...schedule.values()].sort((a, b) => a.date.localeCompare(b.date));
  }
  return database;
}

function commit(next) {
  database = next;
  writeStorage('localStorage', DATA_KEY, next);
  revision += 1;
  listeners.forEach((listener) => listener());
}

function onStorageChange(event) {
  if (event.key !== DATA_KEY && event.key !== null) return;
  database = undefined;
  revision += 1;
  listeners.forEach((listener) => listener());
}

export function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) globalThis.addEventListener?.('storage', onStorageChange);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) globalThis.removeEventListener?.('storage', onStorageChange);
  };
}

export function getRevision() {
  return revision;
}

function newId(prefix) {
  return `${prefix}-${globalThis.crypto.randomUUID()}`;
}

function staffFor(id) {
  return STAFF_MEMBERS.find((staff) => staff.id === id);
}

function actorLabel(id) {
  return id === 'resident' ? 'Resident' : staffFor(id)?.name || 'Staff';
}

function displayTime(timestamp) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? timestamp : date.toLocaleTimeString('en-PH', {
    hour: '2-digit', minute: '2-digit',
  });
}

function requireStaff(actor) {
  const staff = staffFor(actor?.id);
  if (!staff || !['BHW', 'Admin'].includes(staff.role)) {
    throw new Error('Please sign in to the staff workspace.');
  }
  return staff;
}

function requirePermission(actor, permission) {
  const staff = requireStaff(actor);
  if (!hasPermission(staff.role, permission)) {
    throw new Error('Only Admin can access this capability.');
  }
  return staff;
}

function requireAppointment(id, actor) {
  const appointment = getDatabase().appointments.find((item) => item.id === id);
  if (!appointment) throw new Error('This appointment could not be found.');
  if (actor?.id === 'resident') {
    if (actor.resident_id !== appointment.resident_id) {
      throw new Error('You can only change your own appointments.');
    }
    if (!['Requested', 'Approved'].includes(appointment.status)) {
      throw new Error('Only requested or approved appointments can be changed.');
    }
  } else requireStaff(actor);
  return appointment;
}

function leadTime(date) {
  return Math.max(0, Math.round((Date.parse(date) - Date.parse(TODAY_ISO)) / 86400000));
}

function riskFor(resident) {
  if (resident.prior_no_shows >= 2) return 'High Risk';
  if (resident.prior_no_shows === 1 || resident.is_first_time) return 'Moderate Risk';
  return 'Low Risk';
}

// Joined, flat display models preserve the existing UI. They are never stored
// back into the appointments table; all persistent relationships use IDs.
function appointmentView(appointment, residents = getDatabase().residents) {
  const resident = residents.find((item) => item.id === appointment.resident_id);
  const blocks = ['Approved', 'Requested'].includes(appointment.status)
    ? matchingNotices(appointment.date, appointment.service_type, appointment.time_slot) : [];
  return {
    ...appointment,
    patientId: appointment.resident_id,
    patientName: resident?.full_name || 'Unknown resident',
    age: resident?.age,
    gender: resident?.gender,
    purok: resident?.purok || '',
    contact: resident?.contact || '',
    service: appointment.service_type,
    timeSlot: appointment.time_slot,
    riskFlag: appointment.risk_level,
    isColdStart: appointment.is_cold_start,
    bookingSource: appointment.booking_source,
    updatedBy: actorLabel(appointment.updated_by),
    updatedAt: displayTime(appointment.updated_at),
    affected_notice_ids: blocks.map((notice) => notice.id),
    unavailability_reason: blocks.map((notice) => notice.reason).join(' · '),
  };
}

function residentView(resident) {
  return {
    ...resident,
    fullName: resident.full_name,
    priorNoShowCount: resident.prior_no_shows,
    isFirstTime: resident.is_first_time,
    preferredReminder: resident.preferred_reminder || 'SMS',
    consentGiven: resident.consent_given,
    schedulingNotes: resident.scheduling_notes || 'No scheduling preferences recorded.',
  };
}

function auditEntry(appointment, actor, oldStatus, action) {
  return {
    id: newId('AUD'),
    appointment_id: appointment.id,
    staff_id: actor.id === 'resident' ? null : actor.id,
    old_status: oldStatus,
    new_status: appointment.status,
    timestamp: new Date().toISOString(),
    actor_type: actor.id === 'resident' ? 'resident' : 'staff',
    action,
  };
}

function timeOrder(slot) {
  return TIME_SLOTS.indexOf(slot);
}

export async function getAppointments({
  date, startDate, endDate, resident_id, search = '', purok = 'All',
  service = 'All', status = 'All', risk = 'All', page = 1, pageSize,
} = {}) {
  const data = getDatabase();
  const residents = new Map(data.residents.map((resident) => [resident.id, resident]));
  const query = search.trim().toLowerCase();
  const matches = data.appointments.filter((appointment) => {
    const resident = residents.get(appointment.resident_id);
    return (!date || appointment.date === date) &&
      (!startDate || appointment.date >= startDate) &&
      (!endDate || appointment.date <= endDate) &&
      (!resident_id || appointment.resident_id === resident_id) &&
      (purok === 'All' || resident?.purok === purok) &&
      (service === 'All' || appointment.service_type === service) &&
      (status === 'All' || appointment.status === status) &&
      (risk === 'All' || appointment.risk_level === risk) &&
      (!query || `${resident?.full_name} ${resident?.contact} ${appointment.id}`.toLowerCase().includes(query));
  }).sort((a, b) => a.date.localeCompare(b.date) ||
    timeOrder(a.time_slot) - timeOrder(b.time_slot) || a.id.localeCompare(b.id));
  const size = pageSize || Math.max(1, matches.length);
  const currentPage = Math.max(1, Math.min(page, Math.ceil(matches.length / size) || 1));
  return {
    items: matches.slice((currentPage - 1) * size, currentPage * size)
      .map((appointment) => appointmentView(appointment)),
    total: matches.length,
    page: currentPage,
    pageSize: size,
  };
}

export async function getResidents() {
  return getDatabase().residents.map(residentView);
}

export async function getSchedule() {
  return structuredClone(getDatabase().schedule);
}

export async function getAuditLogs({ limit = 8, actor } = {}) {
  requirePermission(actor, 'audit');
  const data = getDatabase();
  return data.audit_logs.slice(0, limit).map((entry) => {
    const appointment = data.appointments.find((item) => item.id === entry.appointment_id);
    const resident = data.residents.find((item) => item.id === appointment?.resident_id);
    return {
      ...entry,
      actor: entry.staff_id ? actorLabel(entry.staff_id) : 'Resident',
      action: entry.action || `Updated to ${entry.new_status}`,
      target: entry.target_label || `${resident?.full_name || 'Resident'} (${entry.appointment_id})`,
      status: entry.new_status || 'Notice',
      timestamp: new Date(entry.timestamp).toLocaleString('en-PH', { dateStyle: 'short', timeStyle: 'short' }),
    };
  });
}

export async function getSlots({ excludeAppointmentId } = {}) {
  const data = getDatabase();
  const active = data.appointments.filter((appointment) =>
    appointment.id !== excludeAppointmentId && !RELEASED_STATUSES.has(appointment.status));
  return {
    notices: structuredClone(data.unavailability_notices),
    services: data.schedule.flatMap((day) => SERVICES.map((service) => {
      const capacity = day.capacityByService[service] || 0;
      const used = active.filter((item) => item.date === day.date && item.service_type === service).length;
      return { date: day.date, service_type: service, capacity, remaining: Math.max(0, capacity - used) };
    })),
    times: data.schedule.flatMap((day) => TIME_SLOTS.map((slot) => ({
      date: day.date,
      time_slot: slot,
      remaining: Math.max(0, 3 - active.filter((item) => item.date === day.date && item.time_slot === slot).length),
    }))),
  };
}

export function slotsLeft(slots, date, service) {
  if (slotBlockReason(slots, date, service) || TIME_SLOTS.every((slot) => slotBlockReason(slots, date, service, slot))) return 0;
  return slots?.services.find((slot) => slot.date === date && slot.service_type === service)?.remaining || 0;
}

export function timeSlotsLeft(slots, date, timeSlot, service) {
  if (slotBlockReason(slots, date, service, timeSlot)) return 0;
  return slots?.times.find((slot) => slot.date === date && slot.time_slot === timeSlot)?.remaining || 0;
}

function assertAvailable(date, service, timeSlot, excludeId) {
  if (date < TODAY_ISO || date > BOOKING_END_DATE) throw new Error('Please choose a date from today through 30 days ahead.');
  const blocks = matchingNotices(date, service, timeSlot);
  if (blocks.length) throw new Error(`Booking unavailable: ${blocks.map((notice) => notice.reason).join(' · ')}`);
  const data = getDatabase();
  const day = data.schedule.find((item) => item.date === date);
  if (!day || date < TODAY_ISO || !SERVICES.includes(service) || !TIME_SLOTS.includes(timeSlot)) {
    throw new Error('Please select an available clinic date, service, and time slot.');
  }
  const active = data.appointments.filter((item) =>
    item.id !== excludeId && item.date === date && !RELEASED_STATUSES.has(item.status));
  if (active.filter((item) => item.service_type === service).length >= day.capacityByService[service]) {
    throw new Error('This service is fully booked on the selected date. Please select another date.');
  }
  if (active.filter((item) => item.time_slot === timeSlot).length >= 3) {
    throw new Error('This time slot is full. Please select another time.');
  }
}

export async function createAppointment(payload, actor) {
  if (actor?.id !== 'resident') requireStaff(actor);
  const fullName = payload.fullName?.trim();
  const age = Number(payload.age);
  if (!fullName || !Number.isInteger(age) || age < 0 || age > 120 ||
      !PUROKS.includes(payload.purok) || !['Female', 'Male', 'Other'].includes(payload.gender)) {
    throw new Error('Please enter valid resident details.');
  }
  const status = actor.id === 'resident' ? 'Requested' : payload.status;
  if (!APPOINTMENT_STATUSES.includes(status)) throw new Error('Invalid appointment status.');
  assertAvailable(payload.date, payload.service, payload.timeSlot);
  const data = getDatabase();
  if (payload.announcement_id) {
    const announcement = data.announcements.find((item) => item.id === payload.announcement_id);
    if (!announcement || announcement.event_date < TODAY_ISO ||
        (announcement.target_puroks !== 'All' && !announcement.target_puroks.includes(payload.purok))) {
      throw new Error('This announcement is no longer available for your Purok. Please choose another event or book a regular visit.');
    }
  }
  const existing = data.residents.find((resident) =>
    resident.full_name.toLowerCase() === fullName.toLowerCase() && resident.contact === payload.contact);
  const resident = {
    ...existing,
    id: existing?.id || newId('PAT'),
    full_name: fullName,
    age,
    gender: payload.gender,
    purok: payload.purok,
    contact: payload.contact,
    prior_no_shows: existing?.prior_no_shows || 0,
    is_first_time: existing?.is_first_time ?? true,
    consent_given: true,
  };
  const timestamp = new Date().toISOString();
  const appointment = {
    id: newId('APT'),
    resident_id: resident.id,
    service_type: payload.service,
    ...(payload.announcement_id ? { announcement_id: payload.announcement_id } : {}),
    date: payload.date,
    time_slot: payload.timeSlot,
    status,
    lead_time_days: leadTime(payload.date),
    created_by: actor.id,
    risk_level: riskFor(resident),
    is_cold_start: resident.is_first_time,
    reminded: status === 'Walk-in',
    booking_source: actor.id === 'resident' ? 'Resident Self-Book' : payload.bookingSource,
    created_at: timestamp,
    updated_by: actor.id,
    updated_at: timestamp,
  };
  const residents = existing
    ? data.residents.map((item) => item.id === resident.id ? resident : item)
    : [resident, ...data.residents];
  commit({
    ...data,
    residents,
    appointments: [appointment, ...data.appointments],
    audit_logs: [auditEntry(appointment, actor, null, `Added ${appointment.booking_source}`), ...data.audit_logs],
    notifications: [{
      id: newId('NOTIF'), type: 'request', title: 'New Booking',
      message: `${resident.full_name} (${resident.purok}) booked ${appointment.service_type} for ${appointment.date} at ${appointment.time_slot}.`,
      time: new Date(timestamp).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }),
      read: false, targetPage: 'appointments',
    }, ...data.notifications],
  });
  return appointmentView(appointment, residents);
}

export async function updateStatus(id, nextStatus, actor) {
  const appointment = requireAppointment(id, actor);
  if (!APPOINTMENT_STATUSES.includes(nextStatus) || (actor.id === 'resident' && nextStatus !== 'Cancelled')) {
    throw new Error('This status change is not available.');
  }
  if (appointment.status === nextStatus) return appointmentView(appointment);
  if (['Approved', 'Walk-in'].includes(nextStatus) && matchingNotices(appointment.date, appointment.service_type, appointment.time_slot).length) {
    throw new Error('This appointment is affected by an unavailability notice. Please reschedule first.');
  }
  if (appointment.date >= TODAY_ISO && RELEASED_STATUSES.has(appointment.status) && !RELEASED_STATUSES.has(nextStatus)) {
    assertAvailable(appointment.date, appointment.service_type, appointment.time_slot, id);
  }
  const data = getDatabase();
  const updated = { ...appointment, status: nextStatus, updated_by: actor.id, updated_at: new Date().toISOString() };
  const noShowDelta = Number(nextStatus === 'No-Show') - Number(appointment.status === 'No-Show');
  commit({
    ...data,
    appointments: data.appointments.map((item) => item.id === id ? updated : item),
    residents: data.residents.map((resident) => resident.id === appointment.resident_id
      ? { ...resident, prior_no_shows: Math.max(0, resident.prior_no_shows + noShowDelta) }
      : resident),
    audit_logs: [auditEntry(updated, actor, appointment.status, `Updated to ${nextStatus}`), ...data.audit_logs],
  });
  return appointmentView(updated);
}

export async function rescheduleAppointment(id, date, timeSlot, actor) {
  const appointment = requireAppointment(id, actor);
  if (!['Requested', 'Approved'].includes(appointment.status)) {
    throw new Error('Only requested or approved appointments can be rescheduled.');
  }
  assertAvailable(date, appointment.service_type, timeSlot, id);
  const data = getDatabase();
  const updated = {
    ...appointment, date, time_slot: timeSlot, status: 'Requested',
    lead_time_days: leadTime(date), reminded: false,
    updated_by: actor.id, updated_at: new Date().toISOString(),
  };
  commit({
    ...data,
    appointments: data.appointments.map((item) => item.id === id ? updated : item),
    audit_logs: [auditEntry(updated, actor, appointment.status, `Rescheduled to ${date} ${timeSlot}`), ...data.audit_logs],
  });
  return appointmentView(updated);
}

export async function markReminded(id, actor) {
  requireStaff(actor);
  const appointment = requireAppointment(id, actor);
  if (appointment.reminded) return;
  const data = getDatabase();
  const updated = { ...appointment, reminded: true, updated_by: actor.id, updated_at: new Date().toISOString() };
  commit({
    ...data,
    appointments: data.appointments.map((item) => item.id === id ? updated : item),
    audit_logs: [auditEntry(updated, actor, appointment.status, 'Attendance reminder recorded'), ...data.audit_logs],
  });
}

export async function adjustCapacity(date, service, delta, actor) {
  requirePermission(actor, 'capacity');
  const data = getDatabase();
  if (!SERVICES.includes(service) || !data.schedule.some((day) => day.date === date)) {
    throw new Error('This clinic schedule could not be found.');
  }
  commit({
    ...data,
    schedule: data.schedule.map((day) => day.date === date ? {
      ...day,
      capacityByService: {
        ...day.capacityByService,
        [service]: Math.max(1, Math.min(30, day.capacityByService[service] + delta)),
      },
    } : day),
  });
}

export async function getNotifications() {
  return structuredClone(getDatabase().notifications);
}

export async function markNotificationsRead(id) {
  const data = getDatabase();
  commit({ ...data, notifications: data.notifications.map((item) =>
    !id || item.id === id ? { ...item, read: true } : item) });
}

export async function getBookingOptions(options) {
  const [schedule, slots] = await Promise.all([getSchedule(), getSlots(options)]);
  return { schedule, slots };
}

export async function getResidentPortal({ resident_id, announcement_id }) {
  const [residents, appointments, options] = await Promise.all([
    getResidents(), getAppointments({ resident_id }), getBookingOptions(),
  ]);
  const bookingContext = announcement_id ? await getAnnouncementBookingContext({ resident_id, announcement_id }) : null;
  return { resident: residents.find((item) => item.id === resident_id), appointments: appointments.items, bookingContext, ...options };
}

export async function getDashboard({ actor } = {}) {
  const staff = requireStaff(actor);
  const [appointments, auditLog, schedule] = await Promise.all([
    getAppointments({ date: TODAY_ISO }),
    hasPermission(staff.role, 'audit') ? getAuditLogs({ actor }) : Promise.resolve([]), getSchedule(),
  ]);
  const today = schedule.find((day) => day.date === TODAY_ISO);
  return { appointments: appointments.items, auditLog,
    todayTotalCapacity: Object.values(today?.capacityByService || {}).reduce((sum, value) => sum + value, 0) };
}

export async function getPatientRecords({ resident_id }) {
  const patients = await getResidents();
  const selectedPatientId = patients.some((patient) => patient.id === resident_id) ? resident_id : patients[0]?.id;
  const appointments = await getAppointments({ resident_id: selectedPatientId });
  return { patients, appointments: appointments.items, selectedPatientId };
}

export async function getScheduleWorkspace() {
  const weekSchedule = await getSchedule();
  const appointments = await getAppointments({ startDate: weekSchedule[0]?.date, endDate: weekSchedule.at(-1)?.date });
  return { weekSchedule, appointments: appointments.items };
}

export async function getReports({ actor } = {}) {
  requirePermission(actor, 'reports');
  return getAppointments();
}

export async function exportAppointmentsCSV({ actor } = {}) {
  requirePermission(actor, 'export');
  const { items } = await getReports({ actor });
  const headers = ['Appointment ID', 'Date', 'Time Slot', 'Resident Name', 'Age', 'Gender',
    'Purok', 'Service', 'Status', 'Risk Flag (Reference)', 'Booking Source'];
  const rows = items.map((a) => [a.id, a.date, a.timeSlot, a.patientName, a.age, a.gender,
    a.purok, a.service, a.status, a.riskFlag, a.bookingSource]);
  const escapeCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  return {
    filename: `booy-health-appointments-${TODAY_ISO}.csv`,
    content: [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n'),
  };
}

export async function getAuditTrail({ actor, page = 1, pageSize = 15 } = {}) {
  requirePermission(actor, 'audit');
  const total = getDatabase().audit_logs.length;
  const size = Math.max(1, Math.min(100, pageSize));
  const currentPage = Math.max(1, Math.min(page, Math.ceil(total / size) || 1));
  const logs = await getAuditLogs({ actor, limit: currentPage * size });
  return { items: logs.slice((currentPage - 1) * size), total, page: currentPage, pageSize: size };
}

export function getStaffSession() {
  const saved = readStorage('sessionStorage', STAFF_KEY);
  const staff = staffFor(saved?.id);
  return staff && staff.role === saved.role ? { ...staff } : null;
}

export async function loginStaff({ role, email, password }) {
  const staff = STAFF_MEMBERS.find((item) => item.role === role && item.email.toLowerCase() === email.toLowerCase());
  if (!staff || password !== DEMO_PASSWORD) throw new Error('Use a matching BHW or Admin demo account and password.');
  writeStorage('sessionStorage', STAFF_KEY, staff);
  return { ...staff };
}

export function logoutStaff() {
  writeStorage('sessionStorage', STAFF_KEY, null);
}

export function getResidentSession() {
  const saved = readStorage('sessionStorage', RESIDENT_KEY);
  return saved?.resident_id && getDatabase().residents.some((item) => item.id === saved.resident_id)
    ? saved : { resident_id: 'PAT-109' };
}

export function saveResidentSession(resident_id) {
  const session = { resident_id };
  writeStorage('sessionStorage', RESIDENT_KEY, session);
  return session;
}

export function getThemePreference() {
  return readStorage('localStorage', THEME_KEY) === 'dark';
}

export function saveThemePreference(darkMode) {
  writeStorage('localStorage', THEME_KEY, darkMode ? 'dark' : 'light');
}

function validDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value || '') &&
    !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

function schedulingAudit(actor, entityType, entityId, label, action) {
  return { id: newId('AUD'), appointment_id: null, staff_id: actor.id,
    old_status: null, new_status: null, timestamp: new Date().toISOString(),
    entity_type: entityType, entity_id: entityId, target_label: label, action };
}

function announcementFields(payload) {
  if (!payload.title?.trim() || !payload.body?.trim() || !ANNOUNCEMENT_CATEGORIES.includes(payload.category) ||
      !validDate(payload.event_date) || (payload.target_puroks !== 'All' &&
        (!Array.isArray(payload.target_puroks) || !payload.target_puroks.length || !payload.target_puroks.every((purok) => PUROKS.includes(purok))))) {
    throw new Error('Enter a title, category, message, event date, and target Puroks.');
  }
  return { title: payload.title.trim(), category: payload.category, body: payload.body.trim(),
    event_date: payload.event_date, target_puroks: payload.target_puroks === 'All' ? 'All' : [...new Set(payload.target_puroks)],
    is_pinned: payload.is_pinned === true };
}

export async function getAnnouncements({ activeOnly = true, purok, actor } = {}) {
  const isAdmin = actor && hasPermission(requireStaff(actor).role, 'manage_announcements');
  const items = getDatabase().announcements.filter((item) =>
    ((!activeOnly && isAdmin) || item.event_date >= TODAY_ISO) &&
    (!purok || item.target_puroks === 'All' || item.target_puroks.includes(purok)));
  return structuredClone(items.sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned) ||
    a.event_date.localeCompare(b.event_date) || b.created_at.localeCompare(a.created_at)));
}

// The public board and compact booking banner use the same scoped service query.
// These are flat display models; the source collections remain unchanged.
export async function getResidentBulletin({ resident_id } = {}) {
  const profile = getDatabase().residents.find((resident) => resident.id === resident_id);
  const purok = profile?.purok || 'Unknown';
  const [announcements, notices] = await Promise.all([
    getAnnouncements({ purok }), getUnavailabilityNotices(),
  ]);
  const items = [
    ...announcements.map((item) => ({ ...item, kind: 'announcement', urgent: false,
      booking_url: `/resident?announcement=${encodeURIComponent(item.id)}#resident-booking` })),
    ...notices.map((item) => ({ ...item, kind: 'unavailability', title: item.notice_type === 'Sudden Errand / Urgent'
      ? 'Urgent clinic schedule update' : 'Clinic schedule advisory', category: 'Schedule Notice',
      body: `${item.reason} Affected service: ${item.service_type === 'All' ? 'all services' : item.service_type}. Affected time: ${item.time_slot}. Check My Appointments before travelling and reschedule an affected booking or contact your BHW.`,
      event_date: item.date, target_puroks: 'All', is_pinned: true,
      urgent: item.notice_type === 'Sudden Errand / Urgent', booking_url: '/resident#my-appointments' })),
  ].sort((a, b) => Number(b.urgent) - Number(a.urgent) || Number(b.is_pinned) - Number(a.is_pinned) ||
    a.event_date.localeCompare(b.event_date) || b.created_at.localeCompare(a.created_at));
  return { purok: profile?.purok || 'All Puroks', items,
    featured: items.find((item) => item.urgent) || items.find((item) => item.is_pinned) || items[0] || null };
}

export async function getAnnouncementBookingContext({ resident_id, announcement_id }) {
  const resident = getDatabase().residents.find((item) => item.id === resident_id);
  const announcements = await getAnnouncements({ purok: resident?.purok || 'Unknown' });
  const announcement = announcements.find((item) => item.id === announcement_id);
  if (!announcement) return { valid: false, message: 'This announcement is no longer available for your Purok. You can still request a regular clinic visit.' };
  const service = announcement.category === 'Vaccination' ? 'Immunization' : 'General Consultation';
  const options = await getBookingOptions();
  const dateAvailable = options.schedule.some((day) => day.date === announcement.event_date) &&
    slotsLeft(options.slots, announcement.event_date, service) > 0;
  const timeSlot = dateAvailable ? TIME_SLOTS.find((slot) => timeSlotsLeft(options.slots, announcement.event_date, slot, service) > 0) : null;
  return { valid: true, announcement_id: announcement.id, title: announcement.title,
    category: announcement.category, event_date: announcement.event_date, service,
    date: timeSlot ? announcement.event_date : null, time_slot: timeSlot || null,
    message: timeSlot
      ? 'The event date and suggested service are selected below. Submit a request for staff review; event participation is confirmed by the BHW.'
      : 'The event date has no published available clinic slot. Choose a clinic visit below to coordinate registration with your BHW; this does not reserve participation in the event.' };
}

export async function createAnnouncement(payload, actor) {
  requirePermission(actor, 'manage_announcements');
  const item = { ...announcementFields(payload), id: newId('ANN'), created_by: actor.id, created_at: new Date().toISOString() };
  const data = getDatabase();
  commit({ ...data, announcements: [item, ...data.announcements],
    audit_logs: [schedulingAudit(actor, 'announcement', item.id, item.title, 'Announcement created'), ...data.audit_logs] });
  return structuredClone(item);
}

export async function updateAnnouncement(id, payload, actor) {
  requirePermission(actor, 'manage_announcements');
  const data = getDatabase();
  const current = data.announcements.find((item) => item.id === id);
  if (!current) throw new Error('Announcement could not be found.');
  const item = { ...current, ...announcementFields({ ...current, ...payload }) };
  commit({ ...data, announcements: data.announcements.map((row) => row.id === id ? item : row),
    audit_logs: [schedulingAudit(actor, 'announcement', id, item.title, 'Announcement updated'), ...data.audit_logs] });
  return structuredClone(item);
}

export async function deleteAnnouncement(id, actor) {
  requirePermission(actor, 'manage_announcements');
  const data = getDatabase();
  const item = data.announcements.find((row) => row.id === id);
  if (!item) throw new Error('Announcement could not be found.');
  commit({ ...data, announcements: data.announcements.filter((row) => row.id !== id),
    audit_logs: [schedulingAudit(actor, 'announcement', id, item.title, 'Announcement deleted'), ...data.audit_logs] });
}

function noticeMatches(notice, date, service, timeSlot) {
  return notice.date === date && (notice.service_type === 'All' || notice.service_type === service) &&
    (notice.time_slot === 'All Day' || notice.time_slot === timeSlot);
}

function matchingNotices(date, service, timeSlot) {
  return getDatabase().unavailability_notices.filter((notice) => noticeMatches(notice, date, service, timeSlot));
}

export function slotBlockReason(slots, date, service, timeSlot) {
  return (slots?.notices || []).filter((notice) => noticeMatches(notice, date, service, timeSlot))
    .map((notice) => notice.reason).join(' · ');
}

export function getDateAvailability(slots, date, service) {
  if (date < TODAY_ISO || date > BOOKING_END_DATE) return { status: 'outside', remaining: 0, reason: 'Outside the 30-day booking window.' };
  const notices = (slots?.notices || []).filter((notice) => notice.date === date &&
    (notice.service_type === 'All' || notice.service_type === service));
  const reason = [...new Set(notices.map((notice) => notice.reason))].join(' · ');
  const blocked = Boolean(slotBlockReason(slots, date, service)) ||
    TIME_SLOTS.every((slot) => Boolean(slotBlockReason(slots, date, service, slot)));
  const capacity = slotsLeft(slots, date, service);
  const times = TIME_SLOTS.reduce((sum, slot) => sum + timeSlotsLeft(slots, date, slot, service), 0);
  const remaining = Math.min(capacity, times);
  return { status: blocked ? 'blocked' : remaining > 0 ? 'available' : 'full', remaining,
    reason: reason || (remaining > 0 ? '' : 'All slots are full for this service.') };
}

function noticeFields(payload) {
  if (!validDate(payload.date) || payload.date < TODAY_ISO ||
      !['All Day', ...TIME_SLOTS].includes(payload.time_slot) ||
      !['All', ...SERVICES].includes(payload.service_type) || !payload.reason?.trim() || !NOTICE_TYPES.includes(payload.notice_type)) {
    throw new Error('Select a current or future date, service, time slot, notice type, and scheduling reason.');
  }
  return { date: payload.date, time_slot: payload.time_slot, service_type: payload.service_type,
    reason: payload.reason.trim(), notice_type: payload.notice_type };
}

export async function getUnavailabilityNotices({ activeOnly = true } = {}) {
  return structuredClone(getDatabase().unavailability_notices.filter((notice) => !activeOnly || notice.date >= TODAY_ISO)
    .sort((a, b) => a.date.localeCompare(b.date) || b.created_at.localeCompare(a.created_at)));
}

export async function createUnavailabilityNotice(payload, actor) {
  const staff = requireStaff(actor);
  const fields = noticeFields(payload);
  requirePermission(actor, fields.notice_type === 'Advance Notice' ? 'manage_notices' : 'urgent_notice');
  const notice = { ...fields, id: newId('BLOCK'), created_by: staff.id, created_at: new Date().toISOString() };
  const data = getDatabase();
  commit({ ...data, unavailability_notices: [notice, ...data.unavailability_notices],
    audit_logs: [schedulingAudit(actor, 'unavailability_notice', notice.id, `${notice.date} ${notice.time_slot}`, `Clinic unavailable: ${notice.reason}`), ...data.audit_logs] });
  return structuredClone(notice);
}

export async function updateUnavailabilityNotice(id, payload, actor) {
  requirePermission(actor, 'manage_notices');
  const data = getDatabase();
  const current = data.unavailability_notices.find((item) => item.id === id);
  if (!current) throw new Error('Unavailability notice could not be found.');
  const notice = { ...current, ...noticeFields({ ...current, ...payload }) };
  commit({ ...data, unavailability_notices: data.unavailability_notices.map((item) => item.id === id ? notice : item),
    notice_notifications: data.notice_notifications.filter((item) => item.notice_id !== id),
    audit_logs: [schedulingAudit(actor, 'unavailability_notice', id, `${notice.date} ${notice.time_slot}`, 'Unavailability notice updated'), ...data.audit_logs] });
  return structuredClone(notice);
}

export async function deleteUnavailabilityNotice(id, actor) {
  requirePermission(actor, 'manage_notices');
  const data = getDatabase();
  if (!data.unavailability_notices.some((notice) => notice.id === id)) throw new Error('Notice could not be found.');
  commit({ ...data, unavailability_notices: data.unavailability_notices.filter((notice) => notice.id !== id),
    audit_logs: [schedulingAudit(actor, 'unavailability_notice', id, id, 'Unavailability block removed'), ...data.audit_logs] });
}

export async function getAffectedResidents({ notice_id, actor } = {}) {
  requireStaff(actor);
  const data = getDatabase();
  const notice = data.unavailability_notices.find((item) => item.id === notice_id);
  if (!notice) throw new Error('Unavailability notice could not be found.');
  return data.appointments.filter((item) => ['Approved', 'Requested'].includes(item.status) &&
    noticeMatches(notice, item.date, item.service_type, item.time_slot)).map((item) => {
    const appointment = appointmentView(item);
    return { appointment_id: item.id, resident_id: item.resident_id, full_name: appointment.patientName,
      purok: appointment.purok, contact: appointment.contact, status: item.status,
      notified: data.notice_notifications.some((row) => row.notice_id === notice_id && row.appointment_id === item.id),
      message: `Hello ${appointment.patientName}, your ${item.service_type} appointment at Booy Health Center on ${item.date} at ${item.time_slot} is affected: ${notice.reason}. Please reschedule through My Appointments or contact your BHW. Your appointment has not been cancelled.` };
  });
}

export async function markAffectedResidentsNotified(noticeId, actor) {
  const residents = await getAffectedResidents({ notice_id: noticeId, actor });
  const pending = residents.filter((resident) => !resident.notified);
  if (!pending.length) return 0;
  const data = getDatabase();
  const timestamp = new Date().toISOString();
  commit({ ...data,
    notice_notifications: [...data.notice_notifications, ...pending.map((resident) => ({
      id: newId('NOTIFIED'), notice_id: noticeId, appointment_id: resident.appointment_id, staff_id: actor.id, notified_at: timestamp,
    }))],
    audit_logs: [...pending.map((resident) => ({ id: newId('AUD'), appointment_id: resident.appointment_id,
      staff_id: actor.id, old_status: resident.status, new_status: resident.status, timestamp,
      notice_id: noticeId, action: 'Resident notified of unavailability (staff confirmation)' })), ...data.audit_logs],
  });
  return pending.length;
}
