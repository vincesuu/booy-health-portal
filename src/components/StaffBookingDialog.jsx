import AssistedBookingModal from './AssistedBookingModal';
import QueryState from './QueryState';
import useServiceQuery from '../hooks/useServiceQuery';
import { useApp } from '../context/AppContext';
import { createAppointment, getBookingOptions, slotsLeft } from '../services/appointmentService';

export default function StaffBookingDialog({ date, timeSlot, onClose }) {
  const { staffSession, showToast } = useApp();
  const query = useServiceQuery(getBookingOptions);
  const onCreateAppointment = async (payload) => {
    const appointment = await createAppointment(payload, staffSession);
    showToast(`Booking saved for ${appointment.patientName}.`);
  };
  return (
    <QueryState query={query}>
      {({ slots }) => <AssistedBookingModal isOpen defaultDate={date} defaultTimeSlot={timeSlot} onClose={onClose}
        onCreateAppointment={onCreateAppointment} getSlotsLeft={(day, service) => slotsLeft(slots, day, service)} />}
    </QueryState>
  );
}
