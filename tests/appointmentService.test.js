import assert from 'node:assert/strict';
import test from 'node:test';
import { APPOINTMENT_STATUSES, TODAY_ISO } from '../src/data/mockData.js';
import { addDays } from '../src/utils/date.js';

let instance = 0;
function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
}

function loadService() {
  return import(`../src/services/appointmentService.js?test=${++instance}`);
}

async function freshService() {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: memoryStorage() });
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: memoryStorage() });
  return loadService();
}

const resident = { id: 'resident', resident_id: 'PAT-109' };
const staff = { id: 'staff-1', role: 'BHW' };
const admin = { id: 'staff-4', role: 'Admin' };
const payload = (overrides = {}) => ({
  fullName: 'Evelyn Sumampong', age: 31, gender: 'Female', purok: 'Purok 1',
  contact: '0915-229-6140', service: 'General Consultation',
  date: addDays(TODAY_ISO, 1), timeSlot: '09:00 AM', status: 'Requested',
  bookingSource: 'Resident Self-Book', ...overrides,
});

test('dashboard queries today; directory filters and pagination apply before display joins', async () => {
  const service = await freshService();
  const dashboard = await service.getDashboard({ actor: staff });
  assert.ok(dashboard.appointments.length > 0);
  assert.ok(dashboard.appointments.every((appointment) => appointment.date === TODAY_ISO));
  const first = await service.getAppointments({ page: 1, pageSize: 15 });
  const second = await service.getAppointments({ page: 2, pageSize: 15 });
  assert.equal(first.items.length, 15);
  assert.equal(first.items.length + second.items.length, first.total);
  assert.ok(!second.items.some((item) => first.items.some((previous) => previous.id === item.id)));
  const filtered = await service.getAppointments({ search: 'Evelyn', page: 99, pageSize: 15 });
  assert.equal(filtered.page, 1);
  assert.ok(filtered.items.every((item) => item.resident_id === 'PAT-109'));
  assert.deepEqual(new Set((await service.getAppointments()).items.map((item) => item.status)), new Set(APPOINTMENT_STATUSES));
});

test('resident bookings remain flat, visible to staff, and survive a service reload', async () => {
  const service = await freshService();
  await service.loginStaff({ role: 'BHW', email: 'elena.oclarit@booyhealth.ph', password: 'BooyPortal2026!' });
  const created = await service.createAppointment(payload(), resident);
  assert.equal(created.created_by, 'resident');
  assert.equal(created.resident_id, 'PAT-109');
  assert.equal(created.lead_time_days, 1);
  const stored = JSON.parse(localStorage.getItem('booyhealth.mock-data.v1'));
  const row = stored.appointments.find((item) => item.id === created.id);
  assert.equal(row.service_type, payload().service);
  assert.ok(!Object.hasOwn(row, 'patientName'));
  assert.ok(Object.values(row).every((value) => typeof value !== 'object' || value === null));
  assert.equal(stored.audit_logs[0].appointment_id, created.id);
  assert.equal(stored.audit_logs[0].staff_id, null);
  const reloaded = await loadService();
  assert.ok((await reloaded.getAppointments()).items.some((item) => item.id === created.id));
  assert.equal(reloaded.getStaffSession().id, 'staff-1');
});

test('all seven statuses work and No-Show counts and audit transitions stay in sync', async () => {
  const service = await freshService();
  const countBefore = (await service.getResidents()).find((item) => item.id === 'PAT-109').prior_no_shows;
  for (const status of APPOINTMENT_STATUSES) await service.updateStatus('APT-2607', status, staff);
  assert.equal((await service.getResidents()).find((item) => item.id === 'PAT-109').prior_no_shows, countBefore + 1);
  const logs = await service.getAuditLogs({ limit: 100, actor: admin });
  await service.updateStatus('APT-2607', 'No-Show', staff);
  assert.equal((await service.getAuditLogs({ limit: 100, actor: admin })).length, logs.length);
  await service.updateStatus('APT-2607', 'Approved', staff);
  assert.equal((await service.getResidents()).find((item) => item.id === 'PAT-109').prior_no_shows, countBefore);
  const [latest] = await service.getAuditLogs({ actor: admin });
  assert.equal(latest.staff_id, staff.id);
  assert.equal(latest.old_status, 'No-Show');
  assert.equal(latest.new_status, 'Approved');
});

test('slot and service capacity are enforced, cancellations release space, and rescheduling excludes itself', async () => {
  const service = await freshService();
  const date = addDays(TODAY_ISO, 1);
  const created = [];
  for (let i = 0; i < 3; i++) created.push(await service.createAppointment(payload({ timeSlot: '11:00 AM' }), resident));
  await assert.rejects(service.createAppointment(payload({ timeSlot: '11:00 AM' }), resident), /time slot is full/);
  await service.rescheduleAppointment(created[0].id, date, '11:00 AM', resident);
  await service.updateStatus(created[0].id, 'Cancelled', resident);
  assert.equal(service.timeSlotsLeft(await service.getSlots(), date, '11:00 AM'), 1);
  await service.adjustCapacity(date, 'General Consultation', -7, admin);
  await assert.rejects(service.createAppointment(payload({ timeSlot: '01:30 PM' }), resident), /fully booked/);
});

test('resident actions are restricted to their ID and staff logout preserves the resident session', async () => {
  const service = await freshService();
  const profile = await service.createAppointment(payload({ fullName: 'New Demo Resident', contact: '0900-000-1111' }), resident);
  service.saveResidentSession(profile.resident_id);
  assert.ok((await service.getResidentPortal(service.getResidentSession())).appointments.every((item) => item.resident_id === profile.resident_id));
  await assert.rejects(service.updateStatus('APT-2603', 'Cancelled', resident), /own appointments/);
  await assert.rejects(service.updateStatus('APT-2607', 'Approved', resident), /not available/);
  await assert.rejects(service.rescheduleAppointment('APT-2603', payload().date, '09:00 AM', resident), /own appointments/);
  await assert.rejects(service.loginStaff({ role: 'Resident', email: 'evelyn.sumampong@booy.ph', password: 'BooyPortal2026!' }));
  await service.loginStaff({ role: 'Admin', email: 'lourdes.bagares@booyhealth.ph', password: 'BooyPortal2026!' });
  service.logoutStaff();
  assert.equal(service.getStaffSession(), null);
  assert.equal(service.getResidentSession().resident_id, profile.resident_id);
  assert.ok((await service.getAppointments({ resident_id: profile.resident_id })).items.some((item) => item.id === profile.id));
});

test('staff assisted bookings and reminder audit entries use staff IDs without changing the resident session', async () => {
  const service = await freshService();
  service.saveResidentSession('PAT-109');
  const created = await service.createAppointment(payload({ status: 'Approved', bookingSource: 'Assisted' }), staff);
  assert.equal(created.created_by, staff.id);
  assert.equal(created.status, 'Approved');
  await service.markReminded(created.id, staff);
  const [audit] = await service.getAuditLogs({ actor: admin });
  assert.equal(audit.staff_id, staff.id);
  assert.equal(audit.appointment_id, created.id);
  assert.equal(service.getResidentSession().resident_id, 'PAT-109');
});

test('BHW daily operations exclude capacity changes, reports, CSV, and audit access', async () => {
  const service = await freshService();
  const date = addDays(TODAY_ISO, 1);
  assert.deepEqual((await service.getDashboard({ actor: staff })).auditLog, []);
  await assert.rejects(service.adjustCapacity(date, 'General Consultation', 1, staff), /Only Admin/);
  await assert.rejects(service.adjustCapacity(date, 'General Consultation', 1, { ...staff, role: 'Admin' }), /Only Admin/);
  await assert.rejects(service.getAuditLogs({ actor: staff }), /Only Admin/);
  await assert.rejects(service.getAuditTrail({ actor: staff }), /Only Admin/);
  await assert.rejects(service.getReports({ actor: staff }), /Only Admin/);
  await assert.rejects(service.exportAppointmentsCSV({ actor: staff }), /Only Admin/);
  assert.ok((await service.getScheduleWorkspace()).weekSchedule.length);
  const booking = await service.createAppointment(payload({ status: 'Walk-in', bookingSource: 'Walk-in' }), staff);
  assert.equal(booking.created_by, staff.id);
});

test('Admin can change capacity, read full audit history and export reports', async () => {
  const service = await freshService();
  const date = addDays(TODAY_ISO, 1);
  const before = (await service.getSchedule()).find((day) => day.date === date).capacityByService['General Consultation'];
  await service.adjustCapacity(date, 'General Consultation', 1, admin);
  assert.equal((await service.getSchedule()).find((day) => day.date === date).capacityByService['General Consultation'], before + 1);
  assert.ok((await service.getDashboard({ actor: admin })).auditLog.length);
  const history = await service.getAuditTrail({ actor: admin, page: 2, pageSize: 2 });
  assert.equal(history.items.length, 2);
  assert.equal(history.page, 2);
  assert.ok((await service.getReports({ actor: admin })).items.length);
  const exported = await service.exportAppointmentsCSV({ actor: admin });
  assert.ok(exported.filename.endsWith('.csv'));
  assert.match(exported.content, /Resident Name/);
  assert.match(exported.content, /Evelyn Sumampong/);
});

test('announcement CRUD is Admin-only; active Purok feeds and pins survive reload', async () => {
  const service = await freshService();
  const form = { title: 'Purok vaccine update', category: 'Vaccination', body: 'Bring your appointment reference.',
    event_date: addDays(TODAY_ISO, 2), target_puroks: ['Purok 1'], is_pinned: false };
  await assert.rejects(service.createAnnouncement(form, staff), /Only Admin/);
  const created = await service.createAnnouncement(form, admin);
  assert.ok((await service.getAnnouncements({ purok: 'Purok 1' })).some((row) => row.id === created.id));
  assert.ok(!(await service.getAnnouncements({ purok: 'Purok 2' })).some((row) => row.id === created.id));
  await assert.rejects(service.updateAnnouncement(created.id, { is_pinned: true }, staff), /Only Admin/);
  await assert.rejects(service.deleteAnnouncement(created.id, staff), /Only Admin/);
  await service.updateAnnouncement(created.id, { is_pinned: true, title: 'Pinned vaccine update' }, admin);
  assert.equal((await service.getAnnouncements({ purok: 'Purok 1' }))[0].id, created.id);
  const loaded = await loadService();
  assert.equal((await loaded.getAnnouncements()).find((row) => row.id === created.id).title, 'Pinned vaccine update');
  await service.updateAnnouncement(created.id, { event_date: addDays(TODAY_ISO, -1) }, admin);
  assert.ok(!(await service.getAnnouncements({ actor: staff, activeOnly: false })).some((row) => row.id === created.id));
  assert.ok((await service.getAnnouncements({ actor: admin, activeOnly: false })).some((row) => row.id === created.id));
  await service.deleteAnnouncement(created.id, admin);
  assert.ok(!(await service.getAnnouncements({ actor: admin, activeOnly: false })).some((row) => row.id === created.id));
});

test('legacy mock data gains the new collections without losing appointments', async () => {
  const service = await freshService();
  const created = await service.createAppointment(payload(), resident);
  const stored = JSON.parse(localStorage.getItem('booyhealth.mock-data.v1'));
  delete stored.announcements;
  delete stored.unavailability_notices;
  delete stored.notice_notifications;
  localStorage.setItem('booyhealth.mock-data.v1', JSON.stringify(stored));
  const reloaded = await loadService();
  assert.ok((await reloaded.getAppointments()).items.some((row) => row.id === created.id));
  assert.ok((await reloaded.getAnnouncements()).length);
  assert.deepEqual(await reloaded.getUnavailabilityNotices(), []);
});

const blockPayload = (overrides = {}) => ({ date: TODAY_ISO, time_slot: '10:30 AM', service_type: 'Follow-up',
  reason: 'Doctor attending an urgent community meeting.', notice_type: 'Sudden Errand / Urgent', ...overrides });

test('BHW can post urgent blocks only; Admin can advance, edit and remove blocks', async () => {
  const service = await freshService();
  await assert.rejects(service.createUnavailabilityNotice(blockPayload({ notice_type: 'Advance Notice' }), staff), /Only Admin/);
  await assert.rejects(service.createUnavailabilityNotice(blockPayload(), resident));
  const urgent = await service.createUnavailabilityNotice(blockPayload(), staff);
  assert.equal(urgent.created_by, staff.id);
  await assert.rejects(service.updateUnavailabilityNotice(urgent.id, { reason: 'Changed' }, staff), /Only Admin/);
  await assert.rejects(service.deleteUnavailabilityNotice(urgent.id, staff), /Only Admin/);
  await service.updateUnavailabilityNotice(urgent.id, { reason: 'Clinic meeting extended.' }, admin);
  await service.deleteUnavailabilityNotice(urgent.id, admin);
  assert.deepEqual(await service.getUnavailabilityNotices(), []);
  const advance = await service.createUnavailabilityNotice(blockPayload({ notice_type: 'Advance Notice', date: addDays(TODAY_ISO, 1) }), admin);
  assert.equal(advance.notice_type, 'Advance Notice');
});

test('blocks scope by date, time and service and reject stale booking forms and approvals', async () => {
  const service = await freshService();
  const notice = await service.createUnavailabilityNotice(blockPayload(), staff);
  const slots = await service.getSlots();
  assert.equal(service.timeSlotsLeft(slots, TODAY_ISO, '10:30 AM', 'Follow-up'), 0);
  assert.ok(service.timeSlotsLeft(slots, TODAY_ISO, '10:30 AM', 'General Consultation') > 0);
  assert.ok(service.timeSlotsLeft(slots, TODAY_ISO, '11:00 AM', 'Follow-up') > 0);
  await assert.rejects(service.createAppointment(payload({ date: TODAY_ISO, service: 'Follow-up', timeSlot: '10:30 AM' }), resident), /Booking unavailable/);
  await assert.rejects(service.rescheduleAppointment('APT-2607', TODAY_ISO, '10:30 AM', resident), /Booking unavailable/);
  const affected = (await service.getAppointments({ resident_id: 'PAT-109' })).items.find((item) => item.id === 'APT-2607');
  assert.ok(affected.affected_notice_ids.includes(notice.id));
  assert.match(affected.unavailability_reason, /urgent community meeting/);
  const created = await service.createAppointment(payload({ date: TODAY_ISO, service: 'Follow-up', timeSlot: '11:00 AM' }), resident);
  await service.createUnavailabilityNotice(blockPayload({ time_slot: '11:00 AM' }), staff);
  await assert.rejects(service.updateStatus(created.id, 'Approved', staff), /unavailability notice/);
  await service.rescheduleAppointment('APT-2607', addDays(TODAY_ISO, 1), '10:30 AM', resident);
  assert.deepEqual((await service.getAffectedResidents({ notice_id: notice.id, actor: staff })), []);
});

test('all-day and all-service blocks disable availability and overlapping blocks stay effective', async () => {
  const service = await freshService();
  const day = addDays(TODAY_ISO, 1);
  const first = await service.createUnavailabilityNotice(blockPayload({ date: day, time_slot: 'All Day', service_type: 'All', notice_type: 'Advance Notice' }), admin);
  const second = await service.createUnavailabilityNotice(blockPayload({ date: day, time_slot: '09:00 AM', service_type: 'General Consultation' }), staff);
  let slots = await service.getSlots();
  assert.equal(service.slotsLeft(slots, day, 'General Consultation'), 0);
  assert.equal(service.slotsLeft(slots, day, 'Immunization'), 0);
  await assert.rejects(service.createAppointment(payload(), resident), /Booking unavailable/);
  await service.deleteUnavailabilityNotice(first.id, admin);
  slots = await service.getSlots();
  assert.ok(service.slotsLeft(slots, day, 'General Consultation') > 0);
  assert.equal(service.timeSlotsLeft(slots, day, '09:00 AM', 'General Consultation'), 0);
  await service.deleteUnavailabilityNotice(second.id, admin);
  assert.ok(service.timeSlotsLeft(await service.getSlots(), day, '09:00 AM', 'General Consultation') > 0);
});

test('notification previews include only affected active bookings; marking logs once without changing status', async () => {
  const service = await freshService();
  const notice = await service.createUnavailabilityNotice(blockPayload(), staff);
  const affected = await service.getAffectedResidents({ notice_id: notice.id, actor: staff });
  assert.equal(affected.length, 1);
  assert.equal(affected[0].full_name, 'Evelyn Sumampong');
  assert.equal(affected[0].purok, 'Purok 1');
  assert.equal(affected[0].contact, '0915-229-6140');
  assert.match(affected[0].message, /Please reschedule/);
  assert.equal(await service.markAffectedResidentsNotified(notice.id, staff), 1);
  assert.equal(await service.markAffectedResidentsNotified(notice.id, staff), 0);
  assert.equal((await service.getAppointments({ resident_id: 'PAT-109' })).items.find((row) => row.id === 'APT-2607').status, 'Approved');
  const [audit] = await service.getAuditLogs({ actor: admin });
  assert.equal(audit.appointment_id, 'APT-2607');
  assert.equal(audit.notice_id, notice.id);
  assert.equal(audit.staff_id, staff.id);
  const refreshed = await loadService();
  assert.equal((await refreshed.getAffectedResidents({ notice_id: notice.id, actor: staff }))[0].notified, true);
});

test('public bulletin scopes events by Purok and prioritizes urgent notices for the compact banner', async () => {
  const service = await freshService();
  const hidden = await service.createAnnouncement({ title: 'Purok 2 event', category: 'Free Tuli', body: 'Coordinate with your BHW.',
    event_date: TODAY_ISO, target_puroks: ['Purok 2'], is_pinned: true }, admin);
  const expired = await service.createAnnouncement({ title: 'Past drive', category: 'Vaccination', body: 'Past event.',
    event_date: addDays(TODAY_ISO, -1), target_puroks: 'All', is_pinned: true }, admin);
  let bulletin = await service.getResidentBulletin({ resident_id: resident.resident_id });
  assert.ok(!bulletin.items.some((item) => item.id === hidden.id || item.id === expired.id));
  assert.equal(bulletin.featured.id, 'ANN-1');
  const urgent = await service.createUnavailabilityNotice(blockPayload(), staff);
  bulletin = await service.getResidentBulletin({ resident_id: resident.resident_id });
  assert.equal(bulletin.featured.id, urgent.id);
  assert.equal(bulletin.featured.category, 'Schedule Notice');
  assert.equal(bulletin.featured.kind, 'unavailability');
  assert.equal(bulletin.items[0].booking_url, '/resident#my-appointments');
  assert.equal(bulletin.items.find((item) => item.id === 'ANN-1').booking_url, '/resident?announcement=ANN-1#resident-booking');
});

test('event booking carries service and an available published date, storing only the source ID', async () => {
  const service = await freshService();
  const context = await service.getAnnouncementBookingContext({ resident_id: resident.resident_id, announcement_id: 'ANN-1' });
  assert.equal(context.valid, true);
  assert.equal(context.service, 'Immunization');
  assert.equal(context.date, addDays(TODAY_ISO, 3));
  assert.ok(context.time_slot);
  const created = await service.createAppointment(payload({ service: context.service, date: context.date,
    timeSlot: context.time_slot, announcement_id: context.announcement_id }), resident);
  assert.equal(created.announcement_id, 'ANN-1');
  const stored = JSON.parse(localStorage.getItem('booyhealth.mock-data.v1')).appointments.find((item) => item.id === created.id);
  assert.equal(stored.announcement_id, 'ANN-1');
  assert.ok(!Object.hasOwn(stored, 'bookingContext'));
  assert.equal(stored.status, 'Requested');
});

test('event handoff handles unpublished, blocked, deleted, and out-of-Purok events', async () => {
  const service = await freshService();
  const unpublished = await service.getAnnouncementBookingContext({ resident_id: resident.resident_id, announcement_id: 'ANN-2' });
  assert.equal(unpublished.valid, true);
  assert.equal(unpublished.date, addDays(TODAY_ISO, 7));
  await service.createUnavailabilityNotice(blockPayload({ date: addDays(TODAY_ISO, 3), time_slot: 'All Day', service_type: 'Immunization' }), staff);
  assert.equal((await service.getAnnouncementBookingContext({ resident_id: resident.resident_id, announcement_id: 'ANN-1' })).date, null);
  await service.deleteAnnouncement('ANN-1', admin);
  assert.equal((await service.getAnnouncementBookingContext({ resident_id: resident.resident_id, announcement_id: 'ANN-1' })).valid, false);
  await assert.rejects(service.createAppointment(payload({ announcement_id: 'ANN-1' }), resident), /no longer available/);
  await service.updateAnnouncement('ANN-2', { target_puroks: ['Purok 2'] }, admin);
  assert.equal((await service.getAnnouncementBookingContext({ resident_id: resident.resident_id, announcement_id: 'ANN-2' })).valid, false);
  await assert.rejects(service.createAppointment(payload({ announcement_id: 'ANN-2' }), resident), /no longer available/);
});

test('rolling schedule includes every day through day 30 and rejects day 31 on save', async () => {
  const service = await freshService();
  const schedule = await service.getSchedule();
  for (let offset = 0; offset <= 30; offset++) assert.ok(schedule.some((day) => day.date === addDays(TODAY_ISO, offset)));
  const created = await service.createAppointment(payload({ date: addDays(TODAY_ISO, 30) }), resident);
  assert.equal(created.date, addDays(TODAY_ISO, 30));
  await assert.rejects(service.createAppointment(payload({ date: addDays(TODAY_ISO, 31) }), resident), /30 days/);
  const date = addDays(TODAY_ISO, 20);
  await service.adjustCapacity(date, 'General Consultation', 2, admin);
  const reloaded = await loadService();
  assert.equal((await reloaded.getSchedule()).find((day) => day.date === date).capacityByService['General Consultation'], 12);
});

test('calendar distinguishes partial notices, blocked dates, full services, and out-of-range days', async () => {
  const service = await freshService();
  const date = addDays(TODAY_ISO, 15);
  await service.createUnavailabilityNotice(blockPayload({ date, service_type: 'General Consultation', time_slot: '09:00 AM' }), staff);
  let availability = service.getDateAvailability(await service.getSlots(), date, 'General Consultation');
  assert.equal(availability.status, 'available');
  assert.match(availability.reason, /urgent community meeting/);
  await service.createUnavailabilityNotice(blockPayload({ date, service_type: 'General Consultation', time_slot: 'All Day' }), staff);
  assert.equal(service.getDateAvailability(await service.getSlots(), date, 'General Consultation').status, 'blocked');
  assert.equal(service.getDateAvailability(await service.getSlots(), date, 'Immunization').status, 'available');
  const fullDate = addDays(TODAY_ISO, 16);
  await service.adjustCapacity(fullDate, 'General Consultation', -9, admin);
  await service.createAppointment(payload({ date: fullDate }), resident);
  availability = service.getDateAvailability(await service.getSlots(), fullDate, 'General Consultation');
  assert.equal(availability.status, 'full');
  assert.equal(availability.remaining, 0);
  assert.equal(service.getDateAvailability(await service.getSlots(), addDays(TODAY_ISO, 31), 'General Consultation').status, 'outside');
});
