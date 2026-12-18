import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { AppContext } from './AppContext';
import * as appointmentService from '../services/appointmentService';

export default function AppProvider({ children }) {
  const revision = useSyncExternalStore(appointmentService.subscribe, appointmentService.getRevision);
  const [staffSession, setStaffSession] = useState(appointmentService.getStaffSession);
  const [residentSession, setResidentSession] = useState(appointmentService.getResidentSession);
  const [darkMode, setDarkMode] = useState(appointmentService.getThemePreference);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    appointmentService.saveResidentSession(residentSession.resident_id);
  }, [residentSession.resident_id]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    appointmentService.saveThemePreference(darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((message) => setToast({ message }), []);

  const loginStaff = async (credentials) => {
    const session = await appointmentService.loginStaff(credentials);
    setStaffSession(session);
  };

  const logoutStaff = () => {
    appointmentService.logoutStaff();
    setStaffSession(null);
  };

  const createResidentBooking = async (payload) => {
    const appointment = await appointmentService.createAppointment(payload, { id: 'resident' });
    setResidentSession(appointmentService.saveResidentSession(appointment.resident_id));
    showToast(`Appointment request saved for ${appointment.patientName}.`);
    return appointment;
  };

  return (
    <AppContext.Provider value={{
      revision, staffSession, residentSession, darkMode, loginStaff, logoutStaff,
      createResidentBooking, showToast, toggleDarkMode: () => setDarkMode((value) => !value),
    }}>
      {children}
      {toast && (
        <div role="status" className="no-print fixed bottom-5 right-5 left-5 sm:left-auto z-[60] solid-card px-4 py-3 shadow-lg text-xs font-bold text-[#0F172A] dark:text-white">
          {toast.message}
        </div>
      )}
    </AppContext.Provider>
  );
}
