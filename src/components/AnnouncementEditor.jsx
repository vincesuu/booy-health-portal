import { useState } from 'react';
import Modal from './Modal';
import { ANNOUNCEMENT_CATEGORIES, PUROKS, TODAY_ISO } from '../data/mockData';

export default function AnnouncementEditor({ announcement, onSave, onClose }) {
  const [form, setForm] = useState(announcement || { title: '', category: 'General Advisory', body: '', event_date: TODAY_ISO, target_puroks: 'All', is_pinned: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const field = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try { await onSave(form); onClose(); }
    catch (error) { setError(error.message); }
    finally { setBusy(false); }
  };
  return <Modal title={announcement ? 'Edit Announcement' : 'Create Announcement'} busy={busy} onClose={onClose}>
    <form onSubmit={submit} className="space-y-4">
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <label className="portal-label">Title<input required maxLength="160" className="portal-input" value={form.title} onChange={(e) => field('title', e.target.value)} /></label>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="portal-label">Category<select aria-label="Category" className="portal-input" value={form.category} onChange={(e) => field('category', e.target.value)}>
          {ANNOUNCEMENT_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
        </select></label>
        <label className="portal-label">Event date<input required type="date" className="portal-input" value={form.event_date} onChange={(e) => field('event_date', e.target.value)} /></label>
      </div>
      <label className="portal-label">Message<textarea aria-label="Message" required rows="5" maxLength="5000" className="portal-input py-3" value={form.body} onChange={(e) => field('body', e.target.value)} /></label>
      <fieldset className="space-y-3"><legend className="text-xs font-semibold mb-2">Target Puroks</legend>
        <label className="flex gap-2 text-sm items-center"><input type="checkbox" checked={form.target_puroks === 'All'} onChange={(e) => field('target_puroks', e.target.checked ? 'All' : [])} />All Puroks</label>
        {form.target_puroks !== 'All' && <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{PUROKS.map((purok) => <label key={purok} className="flex gap-2 items-center text-sm min-h-[44px]">
          <input type="checkbox" checked={form.target_puroks.includes(purok)} onChange={(e) => field('target_puroks', e.target.checked ? [...form.target_puroks, purok] : form.target_puroks.filter((p) => p !== purok))} />{purok}
        </label>)}</div>}
      </fieldset>
      <label className="flex items-center gap-2 text-sm min-h-[44px]"><input type="checkbox" checked={form.is_pinned} onChange={(e) => field('is_pinned', e.target.checked)} />Pin this announcement</label>
      <div className="flex justify-end gap-2"><button type="button" className="portal-secondary" onClick={onClose} disabled={busy}>Cancel</button><button type="submit" className="portal-button" disabled={busy}>{busy ? 'Saving…' : 'Save Announcement'}</button></div>
    </form>
  </Modal>;
}
