import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, MapPin, Megaphone, Pause, Play, Radio, Scissors, Syringe } from 'lucide-react';
import AnnouncementCard from '../components/AnnouncementCard';
import PrivacyNotice from '../components/PrivacyNotice';
import QueryState from '../components/QueryState';
import { useApp } from '../context/AppContext';
import useServiceQuery from '../hooks/useServiceQuery';
import { getResidentBulletin } from '../services/appointmentService';

const FILTERS = ['All', 'Free Tuli', 'Vaccination', 'Advisories'];
const FILTER_ICONS = { All: Megaphone, 'Free Tuli': Scissors, Vaccination: Syringe, Advisories: CalendarDays };
const PARTICLES = [
  ['12%', '24%', 3, '0s'], ['78%', '18%', 4, '-7s'], ['34%', '64%', 3, '-3s'],
  ['88%', '54%', 2, '-11s'], ['19%', '78%', 4, '-9s'], ['63%', '83%', 3, '-4s'],
  ['53%', '13%', 2, '-13s'], ['7%', '49%', 2, '-5s'],
];

function CommunityHero() {
  const [paused, setPaused] = useState(false);
  return <section className={`announcements-hero ${paused ? 'announcements-hero--paused' : ''}`} aria-label="Barangay Booy community health">
    <img className="announcements-hero-image" src="/booy-health-center-hero.png" width="1122" height="1402"
      alt="Illustrative tropical barangay health center with palm trees in warm Bohol daylight" fetchPriority="high" />
    <div className="announcements-hero-flare" aria-hidden="true" />
    <div className="announcements-hero-shade" aria-hidden="true" />
    <div className="announcements-hero-particles" aria-hidden="true">{PARTICLES.map(([left, top, size, delay], index) =>
      <span key={index} style={{ left, top, width: size, height: size, animationDelay: delay }} />)}</div>
    <button type="button" className="hero-motion-toggle" aria-label={paused ? 'Play visual animation' : 'Pause visual animation'}
      aria-pressed={paused} onClick={() => setPaused((value) => !value)}>
      {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
      <span>{paused ? 'Play motion' : 'Pause motion'}</span>
    </button>
    <div className="announcements-hero-copy">
      <div className="hero-editorial">
        <p className="hero-eyebrow">BALITA UG PAHIBALO</p>
        <h2>Health Announcements<br /><span>&amp; Advisories</span></h2>
        <p className="hero-description">Staying connected with Puroks 1–7 for community health drives, vaccination campaigns, and urgent medical scheduling updates in Tagbilaran City, Bohol.</p>
      </div>
      <div className="hero-footer">
        <p className="hero-location"><MapPin className="w-3.5 h-3.5" />Barangay Booy • Tagbilaran City, Bohol</p>
        <div className="hero-live-badge"><span className="notice-live-dot" aria-hidden="true" /><span>Active Health Drives <span aria-hidden="true">•</span> Real-time Updates</span><Radio className="w-5 h-5 shrink-0" /></div>
      </div>
    </div>
  </section>;
}

export default function ResidentAnnouncementsPage() {
  const { residentSession } = useApp();
  const query = useServiceQuery(getResidentBulletin, residentSession);
  const [category, setCategory] = useState('All');
  const [hasFiltered, setHasFiltered] = useState(false);
  return <div className="resident-announcements-page">
    <CommunityHero />
    <section className="announcements-feed" aria-label="Resident announcements feed" tabIndex="0">
      <div className="announcements-feed-heading">
        <p className="feed-eyebrow"><Megaphone className="w-4 h-4" />The community board</p>
        <h1>Barangay Announcements</h1>
        <p className="feed-introduction">A healthier community starts with staying informed. Here’s what’s happening in Barangay Booy.</p>
        <Link to="/resident" className="announcements-book-cta"><CalendarDays aria-hidden="true" /><span>Book a Health Center Visit</span><ArrowRight aria-hidden="true" /></Link>
      </div>
      <div className="announcements-filters" role="group" aria-label="Filter announcements by category">
        {FILTERS.map((filter) => {
          const Icon = FILTER_ICONS[filter];
          return <button key={filter} type="button" aria-pressed={category === filter}
            onClick={() => { setCategory(filter); setHasFiltered(true); }}><Icon aria-hidden="true" />{filter}</button>;
        })}
      </div>
      <QueryState query={query}>{({ items, purok }) => {
        const filtered = items.filter((item) => category === 'All' || (category === 'Advisories'
          ? ['General Advisory', 'Schedule Notice'].includes(item.category) : item.category === category));
        return <>
          <p className="announcements-result-count" role="status">{filtered.length} {filtered.length === 1 ? 'update' : 'updates'} for {purok} &amp; the community</p>
          <div className="announcements-feed-cards">
            {filtered.map((item, index) => <AnnouncementCard key={item.id} announcement={item}
              showPreview variant="feed" animated={!hasFiltered} index={index}>
              <Link to={item.booking_url} className="feed-card-book-link">
                <CalendarDays aria-hidden="true" /><span>{item.kind === 'unavailability' ? 'Check My Appointments' : 'Register / Book Slot'}</span><ArrowRight aria-hidden="true" />
              </Link>
            </AnnouncementCard>)}
            {!filtered.length && <div className="announcements-empty"><Megaphone className="w-7 h-7" /><h2>No updates in this category</h2><p>Check another category or book a regular clinic visit.</p><Link to="/resident" className="portal-secondary">Book a visit <ArrowRight className="w-3.5 h-3.5 ml-2" /></Link></div>}
          </div>
        </>;
      }}</QueryState>
      <div className="announcements-feed-footer"><PrivacyNotice compact /><p>Community events and scheduling information only.</p></div>
    </section>
  </div>;
}
