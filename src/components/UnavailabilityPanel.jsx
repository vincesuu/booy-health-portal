import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { hasPermission } from '../auth/permissions';
import useServiceQuery from '../hooks/useServiceQuery';
import { getUnavailabilityNotices, deleteUnavailabilityNotice } from '../services/appointmentService';
import QueryState from './QueryState';
import ConfirmActionModal from './ConfirmActionModal';
import StatusBadge from './StatusBadge';

export default function UnavailabilityPanel({ onNotify, onEdit }) {
  const { staffSession, showToast } = useApp();
  const query = useServiceQuery(getUnavailabilityNotices);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    setBusy(true);
    try { await deleteUnavailabilityNotice(deleting.id, staffSession); setDeleting(null); showToast('Block removed. Booking availability updated.'); }
    catch (error) { showToast(error.message); }
    finally { setBusy(false); }
  };
  return <section className="solid-card p-5 space-y-3">
    <h2 className="font-bold">Clinic Unavailability Notices</h2>
    <QueryState query={query}>{(notices) => <div className="space-y-3">
      {!notices.length && <p className="text-sm text-[#64748B] dark:text-slate-400">No active blocks. Clinic bookings follow the published schedule.</p>}
      {notices.map((notice) => <div key={notice.id} className="rounded-xl border border-amber-300/60 dark:border-amber-700/60 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-2">
        <StatusBadge label={notice.notice_type} size="xs" />
        <p className="text-sm font-bold">{notice.date} · {notice.time_slot} · {notice.service_type}</p>
        <p className="text-sm break-words">{notice.reason}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="portal-secondary" onClick={() => onNotify(notice)}>Notify Affected Residents</button>
          {hasPermission(staffSession.role, 'manage_notices') && <>
            <button type="button" className="portal-secondary" onClick={() => onEdit(notice)}>Edit Notice</button>
            <button type="button" className="portal-secondary text-red-600 dark:text-red-400" onClick={() => setDeleting(notice)}>Remove Block</button>
          </>}
        </div>
      </div>)}
    </div>}</QueryState>
    <ConfirmActionModal confirmation={deleting ? { title: 'Remove Unavailability Block', summary: `${deleting.date} · ${deleting.time_slot}`,
      description: 'This releases the blocked period for booking, subject to the remaining clinic capacity and other notices.', confirmLabel: 'Remove Block' } : null}
      onConfirm={remove} onCancel={() => setDeleting(null)} busy={busy} />
  </section>;
}
