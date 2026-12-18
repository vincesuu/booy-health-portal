import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import ConfirmActionModal from '../components/ConfirmActionModal';
import PrivacyNotice from '../components/PrivacyNotice';
import ThemeToggle from '../components/ThemeToggle';
import { useApp } from '../context/AppContext';
import useAppointmentActions from '../hooks/useAppointmentActions';
import { rescheduleAppointment } from '../services/appointmentService';
import BooyLogo from '../components/BooyLogo';

export default function ResidentLayout() {
  const { residentSession, darkMode, toggleDarkMode, showToast } = useApp();
  const location = useLocation();
  const isAnnouncements = location.pathname === '/resident/announcements';
  const shellRef = useRef(null);
  const headerRef = useRef(null);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => {
      shellRef.current?.style.setProperty('--resident-header-height', `${headerRef.current.getBoundingClientRect().height}px`);
    });
    observer.observe(headerRef.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  const actor = { id: 'resident', resident_id: residentSession.resident_id };
  const actions = useAppointmentActions(actor);

  const onRescheduleAppointment = async (id, date, timeSlot) => {
    await rescheduleAppointment(id, date, timeSlot, actor);
    showToast(`Appointment rescheduled to ${date} at ${timeSlot}.`);
  };

  return (
    <div ref={shellRef} className="resident-shell min-h-screen bg-[#F8FAFC] dark:bg-[#0B1220] text-[#0F172A] dark:text-white">
      <header ref={headerRef} className="resident-header no-print border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
        <div className="resident-header-inner">
          <Link to="/resident" className="resident-brand-link"><BooyLogo /></Link>
          <nav aria-label="Resident navigation" className="resident-nav">
            <NavLink to="/resident" end className={({ isActive }) => isActive || location.pathname === '/' ? 'active' : ''}>Book &amp; My Visits</NavLink>
            <NavLink to="/resident/announcements" className={({ isActive }) => isActive ? 'active' : ''}>Announcements</NavLink>
          </nav>
          <div className="resident-theme-control"><ThemeToggle darkMode={darkMode} onToggle={toggleDarkMode} /></div>
        </div>
      </header>
      <main className={isAnnouncements ? 'resident-announcements-main' : 'max-w-6xl mx-auto p-4 sm:p-6'}>
        <Outlet context={{
          onRequestCancelAppointment: (appointment) => actions.onUpdateStatus(appointment, 'Cancelled'),
          onRescheduleAppointment,
        }} />
      </main>
      {!isAnnouncements && <footer className="max-w-6xl mx-auto px-4 sm:px-6 pb-6">
        <PrivacyNotice />
      </footer>}
      <ConfirmActionModal pendingAction={actions.pendingAction} onConfirm={actions.confirmAction}
        onCancel={actions.cancelAction} busy={actions.busy} />
    </div>
  );
}
