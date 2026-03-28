# CLAUDE.md — Memphis Italian Festival Kiosk Check-In App

## Project Overview
A kiosk check-in application for the Memphis Italian Festival. Runs on a Samsung Galaxy Tab A9+ (Android 14) in fullscreen kiosk mode. Participants scan QR codes from Eventbrite tickets and get checked in with confirmation displayed on screen. Check-in data is written to a Google Sheet via API.

## Hardware
- Samsung Galaxy Tab A9+ (SM-X210, Android 14)
- USB-C hub with Ethernet + PD passthrough + USB-A ports
- USB barcode/QR scanner (HID keyboard emulation)
- Pedestal kiosk stand with locking bracket
- Wired Ethernet only (no WiFi at venue)

## Tech Stack
- Frontend: HTML/CSS/JS (served locally on tablet via Chrome)
- Data source: Eventbrite API (pre-loaded participant list)
- Data sink: Google Sheets API (check-in records)
- Deployment: ADB push to tablet, Chrome fullscreen kiosk mode
- Kiosk lockdown: Samsung Knox

## Architecture Rules
- Offline-first: participant list cached in localStorage, app works without network
- Scanner input arrives as HID keyboard text followed by Enter key
- Single-page app, no build tools, no frameworks — vanilla HTML/CSS/JS
- All assets served from local filesystem on tablet (`/sdcard/kiosk/`)
- Target screen: 11" tablet (1920x1200)

## Agent Orchestration Rules
- **Main context stays lean** — orchestration only, no direct coding
- **Coding agents**: Curly (primary coder), Beau (UI/UX implementation)
- **Review agents**: Moe (code audit), Larry (UX review), Batman (QA/performance)
- **Documentation**: Chef (docs, git, changelogs)
- **System-level**: Linus (OS/system architecture), Driver (hardware/driver issues)
- All code changes go through a code → review → fix cycle
- Parallel tracks for independent work streams

## Session Protocol
- **60% Context Rule**: When main context reaches ~60%, stop coding, document state, create handoff
- **"close session"**: Triggers snapshot — saves SESSION_NEXT.md with full state for next session
- All progress tracked in PROGRESS.md
- Decisions logged in docs/decisions-log.md

## Code Standards
- No frameworks — vanilla JS only
- CSS: BEM-style naming, CSS custom properties for theming
- Accessibility: WCAG 2.1 AA minimum
- Performance: FCP < 1.8s, no render-blocking resources
- Comments: intent-based ("why"), not descriptive ("what")
- File size: under 300 lines per file, split if larger

## Branding
- Memphis Italian Festival logo: fest.png
- Mascot: luigi.avif
- Colors: Italian flag — Green (#009246), White (#FFFFFF), Red (#CE2B37)
- Background: Dark theme (#1a1a2e)
- Font: System fonts (Segoe UI, Arial, sans-serif)
