# BooyHealthPortal

React + Vite scheduling portal for Barangay Booy. The scope is appointments,
queue capacity, attendance, and reminder coordination; no clinical EMR data.

## Run and verify

```sh
npm install
npm run dev
npm run lint
npm test
npm run build
```

On PowerShell systems that block npm.ps1, use `npm.cmd` for these commands.

## Routes

| URL | Experience |
| --- | --- |
| `/`, `/resident` | Public resident booking and My Appointments |
| `/resident/announcements` | Resident community board with category filters and event booking links |
| `/admin` | BHW/Admin staff sign-in |
| `/admin/dashboard` | Protected dashboard, querying today's appointments |
| `/admin/dashboard/appointments` | Protected appointment directory with filters and 15 rows per page |
| `/admin/dashboard/patients?resident=PAT-109` | Protected resident scheduling record |
| `/admin/dashboard/schedule` | Protected schedule and capacity manager |
| `/admin/dashboard/reports` | Protected scheduling and attendance reports |
| Any unmatched URL | Redirects to `/resident` |

Staff routes redirect to `/admin` when signed out and resume the requested
staff URL after sign-in. Sidebar links support browser Back/Forward and refresh.

Demo accounts (prefilled by the BHW/Admin tabs):

- BHW: `elena.oclarit@booyhealth.ph`
- Admin: `lourdes.bagares@booyhealth.ph`
- Password: `BooyPortal2026!`

## Architecture

- `src/App.jsx` keeps `AppProvider` above `Routes`. `BrowserRouter` is in `main.jsx`.
- `src/layouts/ResidentLayout.jsx` owns the minimal resident header and resident
  confirmation actions. It has no staff navigation or role switcher.
- `src/layouts/AdminLayout.jsx` owns the staff sidebar, notifications, assisted
  booking dialog, and staff confirmation actions.
- `src/routes/PortalRoutes.jsx` connects service queries to existing page
  components. Staff pages and charts load on demand.
- `src/services/appointmentService.js` owns all data reads, writes, validation,
  slot calculations, audit entries, mock storage, and demo sessions. Persistent
  records stay flat and linked by ID. Display joins and field aliases live here
  so pages do not depend on the storage schema.
- `src/hooks/useServiceQuery.js` handles async loading, errors, retries, mutation
  refreshes, and ignores stale responses after route/filter changes.
- Shared status badges, confirmation modals, privacy notices, theme controls,
  and existing charts are reused. Mock records have a single source in
  `src/data/mockData.js`; demo dates are relative to the current local day.

The directory defaults to today. Clear the date or choose **All dates** to see
future and historical bookings. Filters run before pagination in the service.
The dashboard queries only today; resident queries use `resident_id`; scheduling
queries cover the displayed schedule; reports request the full dataset when opened.

All seven statuses remain supported. Reject, Cancel, and No-Show require a
confirmation. Status changes record the previous and new status, and No-Show
changes update the resident count. Service and time-slot capacity checks also run
when saving, including reschedules, to prevent stale form availability from
accepting a full slot.

## Mock data and independent sessions

- `localStorage['booyhealth.mock-data.v1']`: residents, appointments, audit logs,
  schedules, and notifications. Bookings survive route changes and refreshes;
  storage events refresh another open tab's data.
- `sessionStorage['booyhealth.resident-session']`: resident ID (defaults to the
  Evelyn Sumampong demo profile, `PAT-109`). Submitting different resident details
  selects that booking's profile for My Appointments. Records are scoped by ID.
- `sessionStorage['booyhealth.staff-session']`: signed-in BHW/Admin profile.
  Signing out clears only this key.
- `localStorage['booyhealth.theme']`: light/dark preference.

Resident actions always use the resident actor even when staff are also signed
in. Staff bookings store the staff ID in `created_by`; resident bookings store
`resident`. Resident audit events use a null `staff_id`, with `actor_type` identifying
the resident actor. The mock service falls back to memory if storage is unavailable.

For a fresh demo, remove only the `booyhealth.mock-data.v1` key and refresh.
Sessions use separate keys; they do not need to be cleared to reset booking data.

## Express.js + MySQL handoff

The service already exposes asynchronous reads/mutations. Replace its mock adapter
with API calls while keeping the component-facing signatures and display mappings:

| Service operation | Suggested endpoint |
| --- | --- |
| `getAppointments(filters)` | `GET /api/appointments?date=...&page=1&pageSize=15` |
| `createAppointment(payload, actor)` | `POST /api/appointments` |
| `updateStatus(id, status, actor)` | `PATCH /api/appointments/:id/status` |
| `rescheduleAppointment(id, date, slot, actor)` | `PATCH /api/appointments/:id/schedule` |
| `getResidents()` | `GET /api/residents` |
| `getSlots()`, `getSchedule()` | `GET /api/slots`, `GET /api/schedule` |
| `getAuditLogs()` | `GET /api/audit-logs` |

Keep paginated results shaped as `{ items, total, page, pageSize }`. The canonical
fields are `residents(id, full_name, age, gender, purok, contact, prior_no_shows)`,
`appointments(id, resident_id, service_type, date, time_slot, status, lead_time_days,
created_by, risk_level)`, and `audit_logs(id, appointment_id, staff_id, old_status,
new_status, timestamp)`. Extra scheduling metadata is stored in flat columns.

The current route guard and demo password are prototype authentication. An Express
backend should authenticate residents/staff on the server, derive actor IDs from
the session, authorize record access, and commit booking capacity checks, status
updates, resident attendance counts, and audit inserts in database transactions.
No-show risk flags remain scheduling references, not clinical assessments.

Configure the production host to serve `index.html` for frontend URLs, after
handling `/api` and static assets, so direct links and refreshes work with
`BrowserRouter`.
## Staff permissions

Both roles can manage today's queue, attendance statuses and reminders, browse
appointments, read scheduling records, and add residents through Assisted/Walk-in
Booking (also available from Patient Records).

| Capability | BHW Workspace | Admin Workspace |
| --- | --- | --- |
| Dashboard, queue, alerts, appointments | Yes | Yes |
| Read records and add residents with a booking | Yes | Yes |
| Schedule availability | Read-only capacity | Full access |
| Change maximum slot capacity | No | Yes |
| Reports and CSV export | No | Yes |
| Recent audit preview and full Audit Trail | No | Yes |

The full, paginated Audit Trail is at `/admin/dashboard/audit`. Audit entries are
read-only to preserve the activity history. BHW direct links to Reports or Audit
Trail redirect to the dashboard. The role badge is visible in the desktop sidebar
and mobile navigation drawer.

`src/auth/permissions.js` defines the shared role matrix. Navigation and route
checks use it, and service checks resolve the staff ID against the staff directory
before accepting privileged operations. BHW dashboard queries do not retrieve
audit entries. Capacity changes, report queries, CSV generation, and full audit
queries also reject BHW actors at the mock service boundary. The future Express
API must enforce the same permissions using its authenticated server session.

## Announcements and clinic unavailability

`/admin/dashboard/announcements` is available to both staff roles. Admin can
create, edit, pin/unpin, and delete announcements; BHW sees active announcements
without editing controls. Residents see active announcements for All Puroks or
their session profile's Purok, sorted with pinned updates first. Event dates before
today are treated as past announcements and are visible only in Admin management.
Seed announcements are demonstration content.

The booking page has a compact top banner linking to `/resident/announcements`.
Urgent clinic notices take priority, followed by pinned events. The dedicated
community board has an equal-width desktop split: a tropical health-center hero
on the left and an independently scrolling feed on the right. Mobile layouts stack
the hero above the feed. Resident navigation links to both pages.

The board filters All, Free Tuli, Vaccination, and Advisories (General Advisory and
Schedule Notice, including doctor/staff unavailability). It reuses announcement
cards and expandable details. CSS handles the 25-second Ken Burns background,
ambient particles, floating live badge, 260ms card entrances and 200ms details.
A pause control stops the decorative motion; reduced-motion mode disables the
continuous effects. No animation dependency is required.

Register / Book Slot links to `/resident?announcement=ID#resident-booking`.
The service suggests Immunization for vaccination events and General Consultation
for other categories. It selects the event date only when it has a published,
available clinic slot; otherwise the form explains that staff coordination is
needed. Requests remain subject to staff approval and do not confirm event
participation. Bookings store only the optional flat `announcement_id` reference.
Deleted, expired, or out-of-Purok event links are handled safely and are validated
again when saving. `getResidentBulletin` and `getAnnouncementBookingContext` keep
this logic in the service layer. Admin/BHW editing permissions are unchanged.

The locally bundled hero is a generated illustration, not a verified photograph
of the actual building. Its file path and generation prompt are documented in
[hero asset notes](docs/hero-image.md).

The supplied community-healthcare logo is implemented as a shared inline SVG in
`BooyLogo.jsx`, including live wordmark and location subtitles. The resident board
uses large text, generous tap targets, full dates with location icons, warm category
colors, and high contrast in both themes. Identity sources and readability sizes
are documented in [visual identity notes](docs/visual-identity.md).

Staff post blocks from Schedule & Capacity or the Dashboard's urgent quick action.
Admin can post Advance Notice and Sudden Errand / Urgent notices, edit notices,
and remove blocks. BHW can post urgent notices and record resident notifications;
advance notices and changes to existing blocks require Admin.

Blocks match the exact date, All Day or a specific time slot, and All or a specific
service. Overlapping blocks remain effective until each applicable block is
removed. Resident date/time controls show reasons and disable affected periods.
The service checks blocks again when creating bookings, rescheduling, and approving
an affected request, so stale availability cannot bypass the block. Assisted and
walk-in bookings use the same validation. Existing appointment statuses are preserved.

My Appointments shows an urgent scheduling banner on affected Approved/Requested
bookings, with the existing Reschedule action beside it. Rescheduling uses the
current slot availability and excludes the appointment itself from capacity counts.

After posting or editing a notice, Notify Affected Residents lists matching
Approved/Requested appointments, names, Puroks, mobile numbers, and message previews
that staff can copy into their messaging app. Staff contact residents separately, then use Mark Residents
Notified to record confirmation. This does not send SMS. Records persist across
refreshes and repeated marking is a no-op for the same notice/appointment. Editing
a notice resets its current notification tracking so staff can notify residents
about the new information; the earlier audit history remains intact.

New flat collections in the existing mock database:

- `announcements`: `id`, `title`, `category`, `body`, `event_date`, `target_puroks`
  (All or an array), `is_pinned`, `created_by`, `created_at`.
- `unavailability_notices`: `id`, `date`, `time_slot`, `service_type`, `reason`,
  `notice_type`, `created_by`, `created_at`.
- `notice_notifications`: `id`, `notice_id`, `appointment_id`, `staff_id`,
  `notified_at`. Tracking is kept separate from both appointment and notice rows.

`appointmentService.js` exposes announcement and notice CRUD, active/Purok queries,
`slotBlockReason`, `getAffectedResidents`, and `markAffectedResidentsNotified`.
Announcement/notice activity uses flat audit rows with nullable `appointment_id`
and `entity_type`, `entity_id`, and `target_label` for actions without an appointment.
Resident notification audit rows link the appointment, notice, and staff IDs.
Resident display models derive affected notice IDs/reasons without storing copies
of notices inside appointments. Existing mock databases gain the collections
without discarding bookings or changing either session key.

For Express/MySQL, enforce these role checks from server-authenticated staff IDs,
check blocks and capacity inside booking transactions, and make notification
tracking unique by notice/appointment for each notice revision. Keep reasons and
announcements within scheduling and community-event scope; no clinical records.

## Resident 30-day calendar

Step 3 uses a monthly calendar from today through day 30, inclusive. Prev/Next
controls stay within the allowed months. Dates show available, full, blocked, and
selected states with text/notice explanations. Partial-day notices leave the date
selectable while disabling affected time slots. The service validates the same
window again on save and rescheduling.

The mock service fills missing dates with daily demo capacities (10 general,
6 prenatal, 5 immunization, 4 follow-up) and retains saved Admin capacity changes,
bookings, and notices. These are demo opening days; a backend can replace them
with the clinic's actual operating calendar. Singular availability reads '1 slot
left'. Existing databases expand their schedule without resetting records.

## Frosted visual theme

`src/styles/theme.css` provides shared surface and background tokens for resident,
staff, and sign-in layouts. A static pale sky/cyan mesh becomes a muted navy/slate
mesh in dark mode. Cards (including the legacy `solid-card` class), navigation,
sidebars, and modals use 12px backdrop blur with 78% white or 72% navy surfaces.
The default is a solid surface; an `@supports` rule enables transparency and blur
only in supported browsers, including the WebKit-prefixed implementation.

Form controls remain solid or near-solid. Primary actions and selected dates keep
the solid `#1E56D4` blue. Nested cards and the calendar inside the booking card do
not add another backdrop filter. Mobile filter trays use a near-solid surface,
the mesh does not animate, and native dialog backdrops use a plain dimming veil.
Category accents, large resident typography, and all existing interactions remain.
