# feature-checkin-ui

## Purpose
The main kiosk check-in screen for the Memphis Italian Festival. This is the only screen participants see — it must be polished, branded, and accessible.

## Requirements
- [x] Italian flag stripe at top (green/white/red)
- [ ] Memphis Italian Festival logo (fest.png) prominently displayed
- [ ] "Scan Your QR Code" idle prompt with subtle pulse animation
- [ ] Success overlay: green background, checkmark, participant name, "Welcome! You're checked in."
- [ ] Error overlay: red background, X mark, "QR code not recognized"
- [ ] Already-checked-in overlay: amber, warning icon, "Already checked in"
- [ ] Stats bar at bottom: connection status + checked-in count
- [ ] Luigi mascot (luigi.avif) as subtle decoration
- [ ] Dark theme (#1a1a2e background)
- [ ] WCAG 2.1 AA accessible (contrast ratios, focus indicators)
- [ ] Micro-interactions: smooth transitions between states
- [ ] Target: 11" tablet at 1920x1200

## Branding Assets
- fest.png — Memphis Italian Festival circular logo
- luigi.avif — Luigi character mascot
- Colors: Green #009246, White #FFFFFF, Red #CE2B37, Dark #1a1a2e

## Output Files
- styles.css → features/feature-checkin-ui/implementation/styles.css
- HTML structure updates → features/feature-checkin-ui/implementation/index.html
