import { Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppProvider from './context/AppProvider';
import AdminLayout from './layouts/AdminLayout';
import ResidentLayout from './layouts/ResidentLayout';
import RequireStaffAuth from './routes/RequireStaffAuth';
import RequirePermission from './routes/RequirePermission';
import {
  AppointmentsRoute,
  AnnouncementsRoute,
  AuditTrailRoute,
  DashboardRoute,
  PatientRecordsRoute,
  ReportsRoute,
  ResidentPortalRoute,
  ResidentAnnouncementsRoute,
  ScheduleRoute,
  StaffLoginRoute,
} from './routes/PortalRoutes';

export default function App() {
  return (
    <AppProvider>
      <Suspense fallback={<p role="status" className="p-6 text-sm">Loading portal…</p>}>
        <Routes>
          <Route element={<ResidentLayout />}>
            <Route index element={<ResidentPortalRoute />} />
            <Route path="resident" element={<ResidentPortalRoute />} />
            <Route path="resident/announcements" element={<ResidentAnnouncementsRoute />} />
          </Route>
          <Route path="admin" element={<StaffLoginRoute />} />
          <Route element={<RequireStaffAuth />}>
            <Route path="admin/dashboard" element={<AdminLayout />}>
              <Route index element={<DashboardRoute />} />
              <Route path="appointments" element={<AppointmentsRoute />} />
              <Route path="patients" element={<PatientRecordsRoute />} />
              <Route path="schedule" element={<ScheduleRoute />} />
              <Route path="announcements" element={<AnnouncementsRoute />} />
              <Route element={<RequirePermission permission="reports" />}>
                <Route path="reports" element={<ReportsRoute />} />
              </Route>
              <Route element={<RequirePermission permission="audit" />}>
                <Route path="audit" element={<AuditTrailRoute />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/resident" replace />} />
        </Routes>
      </Suspense>
    </AppProvider>
  );
}
