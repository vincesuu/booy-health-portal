import { lazy } from 'react';
import { Navigate, useLocation, useOutletContext, useSearchParams } from 'react-router-dom';
import QueryState from '../components/QueryState';
import { useApp } from '../context/AppContext';
import useServiceQuery from '../hooks/useServiceQuery';
import LoginPage from '../pages/LoginPage';
import ResidentViewPage from '../pages/ResidentViewPage';
import * as service from '../services/appointmentService';
import { hasPermission } from '../auth/permissions';
import ResidentAnnouncementBanner from '../components/ResidentAnnouncementBanner';
import UnavailabilityPanel from '../components/UnavailabilityPanel';

const AppointmentsPage = lazy(() => import('../pages/AppointmentsPage'));
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const PatientRecordsPage = lazy(() => import('../pages/PatientRecordsPage'));
const ReportsPage = lazy(() => import('../pages/ReportsPage'));
const ScheduleManagerPage = lazy(() => import('../pages/ScheduleManagerPage'));
const AuditTrailPage = lazy(() => import('../pages/AuditTrailPage'));
const AnnouncementsPage = lazy(() => import('../pages/AnnouncementsPage'));
const ResidentAnnouncementsPage = lazy(() => import('../pages/ResidentAnnouncementsPage'));

export function StaffLoginRoute() {
  const { staffSession, loginStaff, darkMode, toggleDarkMode } = useApp();
  const location = useLocation();
  const from = location.state?.from;
  const destination = from === '/admin/dashboard' || from?.startsWith('/admin/dashboard/')
    ? from : '/admin/dashboard';
  if (staffSession) return <Navigate to={destination} replace />;
  return <LoginPage onLogin={loginStaff} darkMode={darkMode} onToggleDarkMode={toggleDarkMode} />;
}

export function ResidentPortalRoute() {
  const [params] = useSearchParams();
  const announcementId = params.get('announcement') || undefined;
  const { residentSession, createResidentBooking } = useApp();
  const actions = useOutletContext();
  const query = useServiceQuery(service.getResidentPortal, { ...residentSession, announcement_id: announcementId });
  return <QueryState query={query}>{({ resident, appointments, schedule, slots, bookingContext }) => (
    <>
    <ResidentAnnouncementBanner />
    <ResidentViewPage key={`${resident?.id}:${announcementId || ''}`} resident={resident} appointments={appointments} weekSchedule={schedule}
      bookingContext={bookingContext}
      getSlotsLeft={(date, name) => service.slotsLeft(slots, date, name)}
      getTimeSlotRemaining={(date, slot, name) => service.timeSlotsLeft(slots, date, slot, name)}
      getBlockReason={(date, name, slot) => service.slotBlockReason(slots, date, name, slot)}
      getDateAvailability={(date, name) => service.getDateAvailability(slots, date, name)}
      onCreateResidentBooking={createResidentBooking} {...actions} />
    </>
  )}</QueryState>;
}

export function ResidentAnnouncementsRoute() {
  return <ResidentAnnouncementsPage />;
}

export function DashboardRoute() {
  const { darkMode, staffSession } = useApp();
  const actions = useOutletContext();
  const query = useServiceQuery(service.getDashboard, { actor: staffSession });
  return <QueryState query={query}>{(data) => <DashboardPage {...data} {...actions} darkMode={darkMode}
    canViewAudit={hasPermission(staffSession.role, 'audit')} />}</QueryState>;
}

export function AppointmentsRoute() {
  const actions = useOutletContext();
  return <AppointmentsPage {...actions} />;
}

export function PatientRecordsRoute() {
  const { onOpenAssistedModal } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const selectedPatientId = params.get('resident') || 'PAT-101';
  const query = useServiceQuery(service.getPatientRecords, { resident_id: selectedPatientId });
  return <QueryState query={query}>{(data) => <PatientRecordsPage {...data}
    onAddResident={() => onOpenAssistedModal()}
    onSelectPatient={(id) => setParams({ resident: id })} />}</QueryState>;
}

export function ScheduleRoute() {
  const actions = useOutletContext();
  const { staffSession, showToast } = useApp();
  const query = useServiceQuery(service.getScheduleWorkspace);
  const onAdjustCapacity = async (date, name, delta) => {
    try { await service.adjustCapacity(date, name, delta, staffSession); }
    catch (error) { showToast(error.message); }
  };
  return <div className="space-y-6">
    <QueryState query={query}>{(data) => <ScheduleManagerPage {...data} {...actions}
      onAdjustCapacity={onAdjustCapacity} canAdjustCapacity={hasPermission(staffSession.role, 'capacity')} />}</QueryState>
    <UnavailabilityPanel onNotify={actions.onNotifyAffected} onEdit={(notice) => actions.onPostUnavailability({ notice })} />
  </div>;
}

export function ReportsRoute() {
  const { darkMode, staffSession, showToast } = useApp();
  const query = useServiceQuery(service.getReports, { actor: staffSession });
  const onExportCSV = async () => {
    try { return await service.exportAppointmentsCSV({ actor: staffSession }); }
    catch (error) { showToast(error.message); return null; }
  };
  return <QueryState query={query}>{({ items }) => <ReportsPage appointments={items} darkMode={darkMode}
    onExportCSV={onExportCSV} />}</QueryState>;
}

export function AuditTrailRoute() {
  return <AuditTrailPage />;
}

export function AnnouncementsRoute() {
  return <AnnouncementsPage />;
}
