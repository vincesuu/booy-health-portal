// Vector identity based on the supplied BOOY LOGO.png: a community clinic
// embraced by a stethoscope. Text stays live for clear rendering at any zoom.
export function BooyEmblem({ className = '' }) {
  return <svg viewBox="0 0 112 112" fill="none" className={`booy-emblem ${className}`} aria-hidden="true" focusable="false">
    <path d="M25 49 56 22l31 27v40a7 7 0 0 1-7 7H32a7 7 0 0 1-7-7V49Z" fill="#DFF5FF" />
    <path d="M17 51 56 17l39 34" stroke="#38BDF8" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M31 48 56 26l25 22v38a5 5 0 0 1-5 5H36a5 5 0 0 1-5-5V48Z" fill="#EFFAFF" />
    <rect x="44" y="43" width="10" height="10" rx="1.5" fill="#1E56D4" />
    <rect x="58" y="43" width="10" height="10" rx="1.5" fill="#1E56D4" />
    <rect x="44" y="57" width="10" height="10" rx="1.5" fill="#1E56D4" />
    <rect x="58" y="57" width="10" height="10" rx="1.5" fill="#1E56D4" />
    <path d="M35 77h9l5-7 7 14 6-11 4 4h11" stroke="#BD8B28" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M44 31C30 19 13 29 16 47c3 20 22 37 40 46" stroke="#1E56D4" strokeWidth="6" strokeLinecap="round" />
    <path d="M68 31c14-12 31-2 28 16-3 20-22 37-40 46" stroke="#38BDF8" strokeWidth="6" strokeLinecap="round" />
    <path d="M56 93v7c0 5 6 7 14 7 11 0 18-5 18-13v-3" stroke="#1E56D4" strokeWidth="5" strokeLinecap="round" />
    <circle cx="44" cy="31" r="6" fill="#fff" stroke="#1E56D4" strokeWidth="3" />
    <circle cx="68" cy="31" r="6" fill="#fff" stroke="#38BDF8" strokeWidth="3" />
    <circle cx="88" cy="87" r="7" fill="#F4D481" stroke="#1E56D4" strokeWidth="3" />
    <circle cx="88" cy="87" r="2.5" fill="#1E56D4" />
  </svg>;
}

export default function BooyLogo({ subtitle = 'Resident Self-Service Portal', compact = false }) {
  return <div className={`booy-logo ${compact ? 'booy-logo--compact' : ''}`}>
    <BooyEmblem />
    <div className="booy-logo-type">
      <span className="booy-wordmark">BooyHealthPortal</span>
      <span className="booy-logo-subtitle">{subtitle}</span>
      <span className="booy-logo-location">Brgy. Booy • Tagbilaran City, Bohol</span>
    </div>
  </div>;
}
