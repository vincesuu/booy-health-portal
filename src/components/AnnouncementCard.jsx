import { useId, useState } from 'react';
import { CalendarDays, ChevronDown, Clock, MapPin } from 'lucide-react';
import Collapse from './Collapse';
import StatusBadge from './StatusBadge';
import { dayLabel } from '../utils/date';

export default function AnnouncementCard({ announcement, children, animated = false, index = 0, showPreview = false, variant = 'default' }) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const important = announcement.is_pinned || ['Vaccination', 'Free Tuli', 'Schedule Notice'].includes(announcement.category);
  const isFeed = variant === 'feed';
  const categoryName = announcement.category === 'Free Tuli' ? 'Free Tuli Drive' : announcement.category;
  const categoryLabel = `${announcement.urgent ? 'Urgent • ' : announcement.is_pinned ? 'Pinned • ' : ''}${categoryName}`;
  const categoryTone = { 'Free Tuli': 'tuli', Vaccination: 'vaccine', 'Schedule Notice': 'schedule', 'General Advisory': 'advisory' }[announcement.category] || 'advisory';
  const dateLabel = isFeed ? new Date(`${announcement.event_date}T12:00:00`).toLocaleDateString('en-PH', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  }) : dayLabel(announcement.event_date);
  return <article className={`announcement-card solid-card announcement-card--${variant} ${isFeed ? `announcement-tone--${categoryTone}` : ''} ${announcement.urgent ? 'announcement-card--urgent' : ''} ${animated ? 'notice-entrance' : ''}`}
    style={animated ? { animationDelay: `${[50, 90, 120, 150][Math.min(index, 3)]}ms` } : undefined}>
    <button type="button" className="w-full text-left p-4 sm:p-5 rounded-2xl focus-visible:outline-2 focus-visible:outline-[#2563EB]"
      aria-expanded={open} aria-controls={detailsId} onClick={() => setOpen((value) => !value)}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <StatusBadge label={announcement.category} size={isFeed ? 'lg' : 'xs'} displayLabel={isFeed ? categoryLabel : announcement.category} />
        {important && !isFeed && <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0F766E] dark:text-teal-300">
          <span className="notice-live-dot" aria-hidden="true" />{announcement.urgent ? 'Urgent' : announcement.is_pinned ? 'Pinned' : 'Upcoming event'}
        </span>}
      </div>
      <h3 className="font-bold text-sm sm:text-base">{announcement.title}</h3>
      {isFeed ? <div className="announcement-meta">
        <span><CalendarDays aria-hidden="true" /><time dateTime={announcement.event_date}>{dateLabel}</time></span>
        <span><MapPin aria-hidden="true" />Barangay Booy · {announcement.target_puroks === 'All' ? 'Puroks 1–7' : announcement.target_puroks.join(', ')}</span>
        {announcement.time_slot && <span><Clock aria-hidden="true" />{announcement.time_slot}</span>}
      </div> : <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1.5">{dateLabel} · {announcement.target_puroks === 'All' ? 'All Puroks' : announcement.target_puroks.join(', ')}</p>}
      {showPreview && !open && <p className="announcement-preview mt-3 text-sm leading-relaxed text-[#64748B] dark:text-slate-400 line-clamp-3">{announcement.body}</p>}
      <span className="announcement-details-toggle inline-flex items-center gap-1 mt-3 text-xs font-semibold text-[#2563EB] dark:text-blue-400">
        {open ? 'Hide details' : 'Read details'}<ChevronDown className={`w-3.5 h-3.5 notice-chevron ${open ? 'rotate-180' : ''}`} />
      </span>
    </button>
    <Collapse id={detailsId} open={open}>
      <p className="announcement-full-details px-4 sm:px-5 pb-5 text-sm leading-relaxed text-[#64748B] dark:text-slate-300 whitespace-pre-wrap break-words">{announcement.body}</p>
    </Collapse>
    {children && <div className="px-4 sm:px-5 pb-4 flex flex-wrap gap-2">{children}</div>}
  </article>;
}
