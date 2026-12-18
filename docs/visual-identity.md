# BooyHealthPortal identity and resident readability

The supplied `BOOY LOGO.png` is the visual reference for the community clinic and
heart-shaped stethoscope. Its placeholder lettering is replaced by live portal
typography rather than reproduced in the application.

`src/components/BooyLogo.jsx` is the shared inline SVG identity. It combines a
welcoming clinic house, four-pane window, gentle heartbeat, rounded stethoscope
tips, and a warm gold chestpiece. The palette uses medical blue `#1E56D4`, sky
cyan `#38BDF8`, navy `#0F2557`, and decorative gold. The wordmark uses a local
friendly sans-serif font stack; no font download is needed. A white emblem
surface and light wordmark preserve contrast on dark surfaces.

Resident navigation, the staff sidebar, and sign-in page use the same vector
component. The scenic hero omits duplicate branding. `public/favicon.svg` uses the matching emblem geometry.
The resident wordmark includes both Resident Self-Service Portal and the
Barangay Booy/Tagbilaran City location. Staff surfaces retain staff-specific
subtitles and the separate BHW/Admin workspace badge.

The resident board styles are isolated in `src/styles/resident.css`:

- Desktop cards use 18px body text and 24px titles; mobile cards use 17px and
  23px. Date/location metadata and category labels use 16px text.
- Full dates, location icons, category names, pinned/urgent text, and warm
  red/blue/amber/green accents provide information through both text and color.
- Filter targets are at least 52px high, card booking links at least 56px,
  the main booking action at least 62px, and details controls at least 48px.
- The left hero uses a 75% navy-to-royal-blue gradient and a 25-second
  `scale(1.05)` to `scale(1.12)` Ken Burns cycle. Pause and reduced-motion
  behavior remain available.
- The header height is measured so wrapped brand text and browser zoom do not
  hide the content. Below 1024px, the hero and feed stack. At narrow widths,
  the large filter controls form two columns.
- `/resident` keeps one compact notice banner with the wording Urgent Barangay
  Notice and the View All Announcements link. Event booking and notification
  logic continue to use the existing service layer and role permissions.

The existing scenic image remains a representative illustration, as documented
in [the hero asset notes](hero-image.md). The logo reference does not establish
the actual appearance of the health-center building.
