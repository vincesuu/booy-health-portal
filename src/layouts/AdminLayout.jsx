import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import ConfirmActionModal from '../components/ConfirmActionModal';
import NotificationPanel from '../components/NotificationPanel';
import Sidebar from '../components/Sidebar';
import StaffBookingDialog from '../components/StaffBookingDialog';
import TopBar from '../components/TopBar';
import UnavailabilityEditor from '../components/UnavailabilityEditor';
import NotifyAffectedResidentsModal from '../components/NotifyAffectedResidentsModal';
import { useApp } from '../context/AppContext';
import { TODAY_ISO } from '../data/mockData';
import useAppointmentActions from '../hooks/useAppointmentActions';
import useServiceQuery from '../hooks/useServiceQuery';
import { getNotifications, markNotificationsRead } from '../services/appointmentService';
import { STAFF_PAGES } from '../routes/navigation';

export default function AdminLayout() {
  const { staffSession, logoutStaff, darkMode, toggleDarkMode, showToast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false);
  const [bookingDate, setBookingDate] = useState(null);
  const [bookingTime, setBookingTime] = useState(undefined);
  const [noticeEditor, setNoticeEditor] = useState(null);
  const [noticeToNotify, setNoticeToNotify] = useState(null);
  const notificationQuery = useServiceQuery(getNotifications);
  const notifications = notificationQuery.data || [];
  const actions = useAppointmentActions(staffSession);
  const page = Object.values(STAFF_PAGES).find((item) => item.path === location.pathname) || STAFF_PAGES.dashboard;

  const markRead = async (id) => {
    try { await markNotificationsRead(id); }
    catch (error) { showToast(error.message); }
  };

  return (
    <div className="admin-workspace ambient-canvas min-h-screen flex text-[#0F172A] dark:text-[#F8FAFC]">
      <Sidebar role={staffSession.role} mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)}
        onLogout={() => { logoutStaff(); navigate('/admin', { replace: true }); }} />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar pageTitle={page.title} darkMode={darkMode} onToggleDarkMode={toggleDarkMode}
          unreadCount={notifications.filter((item) => !item.read).length}
          onOpenNotifications={() => setNotificationPanelOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)} activeUserLabel={staffSession.name} />
        <main className="flex-1 p-4 sm:p-6">
          <Outlet context={{
            onUpdateStatus: actions.onUpdateStatus, onMarkReminded: actions.onMarkReminded,
            onOpenAssistedModal: (date, timeSlot) => {
              setBookingTime(typeof timeSlot === 'string' ? timeSlot : undefined);
              setBookingDate(typeof date === 'string' ? date : TODAY_ISO);
            },
            onOpenPatientRecord: (id) => navigate(`${STAFF_PAGES.patients.path}?resident=${encodeURIComponent(id)}`),
            onPostUnavailability: (options = {}) => setNoticeEditor(options),
            onNotifyAffected: setNoticeToNotify,
          }} />
        </main>
      </div>
      <ConfirmActionModal pendingAction={actions.pendingAction} onConfirm={actions.confirmAction}
        onCancel={actions.cancelAction} busy={actions.busy} />
      {bookingDate && <StaffBookingDialog date={bookingDate} timeSlot={bookingTime} onClose={() => setBookingDate(null)} />}
      {noticeEditor && <UnavailabilityEditor {...noticeEditor} onClose={() => setNoticeEditor(null)}
        onSaved={(notice) => { setNoticeEditor(null); setNoticeToNotify(notice); showToast('Unavailability notice posted.'); }} />}
      {noticeToNotify && <NotifyAffectedResidentsModal notice={noticeToNotify} onClose={() => setNoticeToNotify(null)} />}
      <NotificationPanel isOpen={notificationPanelOpen} onClose={() => setNotificationPanelOpen(false)}
        notifications={notifications} onMarkAllRead={() => markRead()}
        onSelectNotification={(item) => {
          markRead(item.id);
          navigate(STAFF_PAGES[item.targetPage]?.path || STAFF_PAGES.appointments.path);
          setNotificationPanelOpen(false);
        }} />
    </div>
  );
}
