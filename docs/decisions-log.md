# Decisions Log

## DEC-001: Samsung Tab A9+ over Raspberry Pi
**Date**: 2026-03-21
**Decision**: Use Samsung Galaxy Tab A9+ (11") instead of Raspberry Pi
**Why**: Pi was too bulky. Tablet provides all-in-one form factor with built-in touchscreen, battery backup, Knox kiosk lockdown, and better portability.
**Trade-off**: Single USB-C port requires hub for Ethernet + scanner + charging.

## DEC-002: Wired Ethernet via USB-C Hub
**Date**: 2026-03-21
**Decision**: Use USB-C hub with Ethernet + PD passthrough
**Why**: No WiFi available at venue. Must use wired Ethernet.
**Trade-off**: More hardware to manage, but reliable network.

## DEC-003: Vanilla HTML/CSS/JS over Native Android App
**Date**: 2026-03-27
**Decision**: Build as a web app (HTML/CSS/JS) running in Chrome, not a native Android APK
**Why**: Faster development, easier iteration, no Android Studio/Gradle toolchain needed.
**Trade-off**: Less control over kiosk lockdown (relies on Knox/Chrome), but acceptable.

## DEC-004: Offline-First with localStorage
**Date**: 2026-03-27
**Decision**: Cache participant list in localStorage, run check-ins offline
**Why**: Network may be unreliable at venue. App must work even if Ethernet drops.
**Trade-off**: Data sync may lag, but check-in state is preserved locally.

## DEC-005: USB Scanner over Bluetooth
**Date**: 2026-03-21
**Decision**: Use wired USB barcode scanner through the hub instead of Bluetooth
**Why**: More reliable, no pairing issues, no battery to charge, powered by hub.
**Trade-off**: Uses one USB-A port on hub.

## DEC-006: Document-level keydown capture instead of hidden input
**Date**: 2026-03-27
**Decision**: Capture USB HID scanner input via document.addEventListener('keydown') instead of a hidden input element.
**Why**: Android Chrome does not reliably pass USB HID keyboard input to focused input elements. The hidden input approach worked on desktop Chromium (Pi) but failed on Android. Document-level keydown capture works because Android Chrome dispatches keyboard events to the document regardless of focus state.
**Trade-off**: Must buffer characters and use a timeout to distinguish scanner input from manual keyboard use. 500ms buffer timeout handles this.

## DEC-007: Single inlined HTML file
**Date**: 2026-03-27
**Decision**: Bundle all CSS and JS inline in index.html instead of separate files.
**Why**: Chrome on Android had issues loading separate JS files from the server due to caching. A single file eliminates load order issues and ensures all code is available immediately.
**Trade-off**: Harder to maintain — but the source-of-truth files (app.js, api.js, styles.css) are kept separately for development.

## DEC-008: Google Apps Script webhook for Sheets
**Date**: 2026-03-27
**Decision**: Use a Google Apps Script web app as a webhook endpoint for writing check-in data to Google Sheets, instead of server-side gspread.
**Why**: Tablet is standalone — no server at venue. The Apps Script webhook accepts POST requests directly from the browser with no auth required on the client side.
**Trade-off**: Uses no-cors mode (opaque response), so we can't confirm writes succeeded from the client. Offline queue handles failures.
