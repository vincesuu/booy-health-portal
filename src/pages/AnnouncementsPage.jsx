import { useState } from 'react';
import { hasPermission } from '../auth/permissions';
import { useApp } from '../context/AppContext';
import useServiceQuery from '../hooks/useServiceQuery';
import { getAnnouncements, createAnnouncement, updateAnnouncement, deleteAnnouncement } from '../services/appointmentService';
import AnnouncementCard from '../components/AnnouncementCard';
import AnnouncementEditor from '../components/AnnouncementEditor';
import ConfirmActionModal from '../components/ConfirmActionModal';
import QueryState from '../components/QueryState';
import { TODAY_ISO } from '../data/mockData';

export default function AnnouncementsPage() {
  const { staffSession, showToast } = useApp();
  const canManage = hasPermission(staffSession.role, 'manage_announcements');
  const query = useServiceQuery(getAnnouncements, { actor: staffSession, activeOnly: !canManage });
  const [editor, setEditor] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const save = async (form) => {
    if (editor.announcement) await updateAnnouncement(editor.announcement.id, form, staffSession);
    else await createAnnouncement(form, staffSession);
    showToast('Announcement saved.');
  };
  const togglePin = async (item) => {
    try { await updateAnnouncement(item.id, { is_pinned: !item.is_pinned }, staffSession); }
    catch (error) { showToast(error.message); }
  };
  const remove = async () => {
    setBusy(true);
    try { await deleteAnnouncement(deleting.id, staffSession); setDeleting(null); showToast('Announcement deleted.'); }
    catch (error) { showToast(error.message); }
    finally { setBusy(false); }
  };
  return <div className="space-y-5">
    <section className="solid-card p-5 flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-bold">Barangay Announcements</h2><p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">{canManage ? 'Publish community events and scheduling updates. Past event dates are hidden from residents.' : 'Active community events and schedule updates. Contact Admin for changes.'}</p></div>
      {canManage && <button type="button" className="portal-button" onClick={() => setEditor({ announcement: null })}>Create Announcement</button>}
    </section>
    <QueryState query={query}>{(items) => <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {!items.length && <p className="text-sm">No active announcements.</p>}
      {items.map((item) => <AnnouncementCard key={item.id} announcement={item}>
        {canManage && <>
          {item.event_date < TODAY_ISO && <span className="text-xs w-full text-[#64748B]">Past event · Hidden from residents</span>}
          <button type="button" className="portal-secondary" onClick={() => setEditor({ announcement: item })}>Edit</button>
          <button type="button" className="portal-secondary" onClick={() => togglePin(item)}>{item.is_pinned ? 'Unpin' : 'Pin'}</button>
          <button type="button" className="portal-secondary text-red-600 dark:text-red-400" onClick={() => setDeleting(item)}>Delete</button>
        </>}
      </AnnouncementCard>)}
    </div>}</QueryState>
    {editor && <AnnouncementEditor announcement={editor.announcement} onSave={save} onClose={() => setEditor(null)} />}
    <ConfirmActionModal confirmation={deleting ? { title: 'Delete Announcement', summary: deleting.title,
      description: 'This announcement will be removed from the resident and staff portals. The change is recorded in the audit trail.', confirmLabel: 'Delete Announcement' } : null}
      onConfirm={remove} onCancel={() => setDeleting(null)} busy={busy} />
  </div>;
}
