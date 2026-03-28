# Project Plan — Memphis Italian Festival Kiosk Check-In

## Tracks (Parallel Execution)

### Track 1: Check-In UI (Beau → Moe review)
Core kiosk check-in screen with Memphis Italian Festival branding.
- Idle screen with logo, scan prompt, and subtle animations
- Success screen (green) with participant name and confirmation
- Error screen (red) for unrecognized QR codes
- Already-checked-in screen (yellow/amber) warning
- Stats bar showing checked-in count
- Italian flag color theme throughout
- Responsive for 11" tablet (1920x1200)
- WCAG 2.1 AA accessible

### Track 2: Scanner & Check-In Logic (Curly → Moe review)
QR scanner input handling and participant lookup.
- Hidden input field captures HID keyboard input from USB scanner
- Parse QR code data (Eventbrite format)
- Lookup participant in local data store
- Check-in state management (prevent duplicates)
- localStorage persistence for offline resilience
- Error handling for malformed scans

### Track 3: API Integration (Curly → Moe review)
Eventbrite data loading and Google Sheet write-back.
- Fetch participant list from Eventbrite API
- Cache participants in localStorage
- Write check-in events to Google Sheet API
- Retry logic for failed writes
- Connection status monitoring

### Track 4: Kiosk Deployment (Linus/Driver focus)
Android tablet lockdown and deployment.
- ADB deployment scripts
- Chrome kiosk mode configuration
- Samsung Knox lockdown settings
- Auto-launch on boot
- Prevent user from exiting app

## Dependencies
- Track 1 and Track 2 are independent → run in parallel
- Track 3 depends on Track 2 data structures
- Track 4 depends on all tracks being complete

## Final Review
After all tracks complete:
1. Larry — Full UX journey review
2. Moe — Final code audit against requirements
3. Batman — Performance, accessibility, and visual QA
