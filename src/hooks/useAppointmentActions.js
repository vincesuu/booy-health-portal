import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { markReminded, updateStatus } from '../services/appointmentService';

const CONFIRM_STATUSES = new Set(['Rejected', 'Cancelled', 'No-Show']);

export default function useAppointmentActions(actor) {
  const { showToast } = useApp();
  const [pendingAction, setPendingAction] = useState(null);
  const [busy, setBusy] = useState(false);

  const applyStatus = async (appointment, nextStatus) => {
    setBusy(true);
    try {
      await updateStatus(appointment.id, nextStatus, actor);
      showToast(`${appointment.patientName} marked as ${nextStatus}.`);
      setPendingAction(null);
    } catch (error) {
      showToast(error.message);
    } finally {
      setBusy(false);
    }
  };

  return {
    pendingAction,
    busy,
    cancelAction: () => { if (!busy) setPendingAction(null); },
    confirmAction: () => {
      if (pendingAction && !busy) applyStatus(pendingAction.appointment, pendingAction.nextStatus);
    },
    onUpdateStatus: (appointment, nextStatus) => {
      if (busy || appointment.status === nextStatus) return;
      if (CONFIRM_STATUSES.has(nextStatus)) setPendingAction({ appointment, nextStatus });
      else applyStatus(appointment, nextStatus);
    },
    onMarkReminded: async (id) => {
      try {
        await markReminded(id, actor);
        showToast('Attendance reminder recorded.');
      } catch (error) {
        showToast(error.message);
      }
    },
  };
}
