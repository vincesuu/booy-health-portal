import { useState } from 'react';
import Modal from './Modal';
import QueryState from './QueryState';
import StatusBadge from './StatusBadge';
import { useApp } from '../context/AppContext';
import useServiceQuery from '../hooks/useServiceQuery';
import { getAffectedResidents, markAffectedResidentsNotified } from '../services/appointmentService';

export default function NotifyAffectedResidentsModal({ notice, onClose }) {
  const { staffSession, showToast } = useApp();
  const query = useServiceQuery(getAffectedResidents, { notice_id: notice.id, actor: staffSession });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mark = async () => {
    setBusy(true); setError('');
    try {
      const count = await markAffectedResidentsNotified(notice.id, staffSession);
      showToast(`Notification recorded for ${count} affected booking${count === 1 ? '' : 's'}.`);
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  };
  return <Modal title="Notify Affected Residents" onClose={onClose} busy={busy}>
    <p className="text-sm font-semibold">{notice.date} · {notice.time_slot} · {notice.service_type}</p>
    <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1 mb-4">{notice.reason}</p>
    <p className="text-xs mb-4 text-[#64748B] dark:text-slate-400">Contact the residents using the previews below, then mark them notified. This records your confirmation in the audit trail; it does not send SMS.</p>
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    <QueryState query={query}>{(residents) => <>
      <p className="text-xs font-bold mb-3">{residents.length} affected bookings · {residents.filter((resident) => !resident.notified).length} awaiting notification</p>
      <div className="space-y-3">
        {residents.map((resident) => <div key={resident.appointment_id} className="solid-card p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-bold text-sm">{resident.full_name}</p><StatusBadge label={resident.notified ? 'Reminded' : resident.status} size="xs" /></div>
          <p className="text-xs text-[#64748B] dark:text-slate-400">{resident.purok} · {resident.contact}</p>
          <label className="portal-label">Message preview for {resident.full_name}<textarea aria-label={`Message preview for ${resident.full_name}`} readOnly rows="5" className="portal-input text-xs py-3" value={resident.message} /></label>
        </div>)}
        {!residents.length && <p className="text-sm py-4">No Approved or Requested bookings are affected by this block.</p>}
      </div>
      <div className="mt-5 flex justify-end gap-2"><button type="button" className="portal-secondary" onClick={onClose} disabled={busy}>Close</button><button type="button" className="portal-button" onClick={mark} disabled={busy || !residents.some((resident) => !resident.notified)}>{busy ? 'Recording…' : 'Mark Residents Notified'}</button></div>
    </>}</QueryState>
  </Modal>;
}
