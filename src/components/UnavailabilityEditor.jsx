import { useState } from 'react';
import Modal from './Modal';
import { NOTICE_TYPES, SERVICES, TIME_SLOTS, TODAY_ISO } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { hasPermission } from '../auth/permissions';
import { createUnavailabilityNotice, updateUnavailabilityNotice } from '../services/appointmentService';

export default function UnavailabilityEditor({ date = TODAY_ISO, urgent = false, notice, onSaved, onClose }) {
  const { staffSession } = useApp();
  const canManage = hasPermission(staffSession.role, 'manage_notices');
  const [form, setForm] = useState(notice || { date, time_slot: 'All Day', service_type: 'All', reason: '',
    notice_type: urgent || !canManage ? 'Sudden Errand / Urgent' : 'Advance Notice' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const field = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const saved = notice ? await updateUnavailabilityNotice(notice.id, form, staffSession)
        : await createUnavailabilityNotice(form, staffSession);
      onSaved(saved);
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  };
  return <Modal title={notice ? 'Edit Unavailability Notice' : 'Block Date / Post Unavailability Notice'} busy={busy} onClose={onClose}>
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-[#64748B] dark:text-slate-400">Affected bookings remain on record. Residents will see the reason and can reschedule. Keep the reason limited to clinic availability.</p>
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <label className="portal-label">Notice type<select aria-label="Notice type" className="portal-input" value={form.notice_type} onChange={(e) => field('notice_type', e.target.value)}>
        {(canManage ? NOTICE_TYPES : ['Sudden Errand / Urgent']).map((type) => <option key={type}>{type}</option>)}
      </select></label>
      {!canManage && <p className="text-xs text-[#64748B] dark:text-slate-400">BHW accounts may post urgent blocks. Advance notices and changes to existing blocks require Admin.</p>}
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="portal-label">Blocked date<input required type="date" min={TODAY_ISO} className="portal-input" value={form.date} onChange={(e) => field('date', e.target.value)} /></label>
        <label className="portal-label">Time slot<select aria-label="Time slot" className="portal-input" value={form.time_slot} onChange={(e) => field('time_slot', e.target.value)}>{['All Day', ...TIME_SLOTS].map((slot) => <option key={slot}>{slot}</option>)}</select></label>
      </div>
      <label className="portal-label">Affected service<select aria-label="Affected service" className="portal-input" value={form.service_type} onChange={(e) => field('service_type', e.target.value)}>{['All', ...SERVICES].map((service) => <option key={service}>{service}</option>)}</select></label>
      <label className="portal-label">Reason<textarea aria-label="Reason" required rows="3" maxLength="1000" className="portal-input py-3" placeholder="e.g., The doctor is attending an urgent barangay meeting." value={form.reason} onChange={(e) => field('reason', e.target.value)} /></label>
      <div className="flex justify-end gap-2"><button type="button" className="portal-secondary" onClick={onClose} disabled={busy}>Cancel</button><button type="submit" className="portal-button" disabled={busy}>{busy ? 'Posting…' : notice ? 'Save Notice' : 'Post Notice & Review Residents'}</button></div>
    </form>
  </Modal>;
}
