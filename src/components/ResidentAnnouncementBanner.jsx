import { Link } from 'react-router-dom';
import { ArrowRight, Megaphone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import useServiceQuery from '../hooks/useServiceQuery';
import { getResidentBulletin } from '../services/appointmentService';

export default function ResidentAnnouncementBanner() {
  const { residentSession } = useApp();
  const query = useServiceQuery(getResidentBulletin, residentSession);
  const item = query.data?.featured;
  return <aside className={`resident-announcement-banner ${item?.urgent ? 'resident-announcement-banner--urgent' : ''}`} aria-label="Latest barangay announcement">
    <Megaphone className="w-4 h-4 shrink-0" aria-hidden="true" />
    <p className="min-w-0 flex-1 line-clamp-2">
      <strong>{item?.urgent || item?.is_pinned ? 'Urgent Barangay Notice: ' : 'Barangay Notice: '}</strong>
      {query.error ? 'View the announcements page for community updates.' : item ? item.kind === 'unavailability' ? `${item.event_date} · ${item.reason}` : item.title : query.loading ? 'Loading community updates…' : 'Stay informed about community events and clinic schedules.'}
    </p>
    <Link to="/resident/announcements" className="inline-flex items-center gap-2 font-bold shrink-0 underline underline-offset-4">
      View All Announcements <ArrowRight className="w-3.5 h-3.5" />
    </Link>
  </aside>;
}
