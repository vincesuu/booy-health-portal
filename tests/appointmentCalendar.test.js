import assert from 'node:assert/strict';
import test from 'node:test';
import { STAFF_MEMBERS } from '../src/data/mockData.js';
import { appointmentSummary, calendarRange, daysBetween, purokBhw, shiftCalendar, slotMinutes, slotRange } from '../src/utils/appointmentCalendar.js';

test('calendar periods use local Sunday–Saturday weeks across month and year boundaries', () => {
  assert.deepEqual(calendarRange('2027-01-01', 'Week'), { start: '2026-12-27', end: '2027-01-02' });
  assert.deepEqual(calendarRange('2028-02-29', 'Month'), { start: '2028-02-01', end: '2028-02-29' });
  assert.deepEqual(calendarRange('2026-12-20', 'Day'), { start: '2026-12-20', end: '2026-12-20' });
  assert.equal(daysBetween('2026-12-27', '2027-01-02').length, 7);
  assert.equal(shiftCalendar('2027-01-31', 'Month', 1), '2027-02-01');
  assert.equal(shiftCalendar('2027-01-01', 'Week', -1), '2026-12-25');
});

test('calendar slot ordering and ranges preserve AM/PM around midday', () => {
  assert.equal(slotMinutes('12:00 AM'), 0);
  assert.equal(slotMinutes('12:00 PM'), 720);
  assert.equal(slotMinutes('01:30 PM'), 810);
  assert.equal(slotRange('11:30 AM'), '11:30 AM – 12:00 PM');
  assert.equal(slotRange('03:30 PM'), '03:30 PM – 04:00 PM');
});

test('summary does not drop approved, walk-in or rejected appointments from the total', () => {
  const items = ['Requested', 'Requested', 'Approved', 'Completed', 'Cancelled', 'No-Show', 'Walk-in', 'Rejected']
    .map((status) => ({ status }));
  assert.deepEqual(appointmentSummary(items), [8, 2, 1, 2]);
});

test('staff labels follow existing Purok coverage without creating assignment data', () => {
  assert.equal(purokBhw('Purok 1', STAFF_MEMBERS), 'BHW Elena Oclarit');
  assert.equal(purokBhw('Purok 3', STAFF_MEMBERS), 'BHW Elena Oclarit');
  assert.equal(purokBhw('Purok 4', STAFF_MEMBERS), 'BHW Grace Tubal');
  assert.equal(purokBhw('Purok 7', STAFF_MEMBERS), 'BHW Maricel Apale');
  assert.equal(purokBhw('', STAFF_MEMBERS), 'BHW desk');
});
