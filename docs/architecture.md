# Architecture — Kiosk Check-In App

## Overview
Single-page web application served locally from the Android tablet filesystem. No server, no build tools, no frameworks.

## Component Diagram
```
┌─────────────────────────────────────┐
│          Samsung Tab A9+            │
│                                     │
│  ┌───────────────────────────────┐  │
│  │     Chrome (Fullscreen)       │  │
│  │                               │  │
│  │  ┌─────────┐  ┌───────────┐  │  │
│  │  │  UI     │  │  Scanner   │  │  │
│  │  │  Layer  │←→│  Handler   │  │  │
│  │  └────┬────┘  └─────┬─────┘  │  │
│  │       │             │         │  │
│  │  ┌────▼─────────────▼─────┐  │  │
│  │  │    Check-In Engine     │  │  │
│  │  │  (participant lookup,  │  │  │
│  │  │   state management)    │  │  │
│  │  └────┬───────────┬───────┘  │  │
│  │       │           │          │  │
│  │  ┌────▼────┐ ┌────▼───────┐ │  │
│  │  │ Local   │ │  API Layer │ │  │
│  │  │ Storage │ │ (Sheet +   │ │  │
│  │  │ Cache   │ │ Eventbrite)│ │  │
│  │  └─────────┘ └────────────┘ │  │
│  └───────────────────────────────┘  │
│                                     │
│  USB-C Hub                          │
│  ├── Ethernet (wired network)       │
│  ├── USB QR Scanner (HID keyboard)  │
│  └── USB-C PD (power)              │
└─────────────────────────────────────┘
```

## File Structure on Tablet
```
/sdcard/kiosk/
├── index.html      ← main app (entry point)
├── styles.css      ← all styles
├── app.js          ← check-in logic + scanner handler
├── api.js          ← Eventbrite + Google Sheet integration
├── fest.png        ← Memphis Italian Festival logo
└── luigi.avif      ← Luigi mascot image
```

## Data Flow
1. **Boot**: Chrome launches → loads index.html from /sdcard/kiosk/
2. **Init**: app.js loads participant list (localStorage cache → Eventbrite API fallback)
3. **Idle**: UI shows branded scan prompt, hidden input captures focus
4. **Scan**: QR scanner sends text + Enter → hidden input captures it
5. **Lookup**: app.js searches participant list by QR code value
6. **Result**: UI shows success/error/duplicate overlay for 4 seconds
7. **Write**: api.js POSTs check-in record to Google Sheet API
8. **Reset**: UI returns to idle state, ready for next scan
