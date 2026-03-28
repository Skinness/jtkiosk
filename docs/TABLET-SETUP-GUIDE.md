# Tablet Setup Guide — Memphis Italian Festival Check-In Kiosk

This guide covers every step needed to configure a Samsung Galaxy Tab A9+ as a
check-in kiosk. Follow it in order. If you are setting up a second (or
replacement) tablet, start from Section 1 — every section applies.

---

## Prerequisites

| Item | Notes |
|------|-------|
| Samsung Galaxy Tab A9+ (SM-X210, Android 14) | Factory-reset or freshly unboxed |
| USB-C hub with Ethernet + PD passthrough + USB-A | Powers tablet, provides Ethernet and scanner ports |
| USB barcode/QR scanner (Eyoyo) | Must be in USB HID Keyboard mode (see Section 5) |
| Pedestal kiosk stand with locking bracket | For event-day deployment |
| USB-C **data** cable (not charge-only) | Connects tablet to Windows server for ADB setup |
| USB-C charger (25 W recommended) | Plugs into hub PD passthrough port |
| Ethernet cable | Venue has no WiFi — wired only |
| Windows server with ADB installed | See Section 2 if ADB is not yet installed |

---

## 1. Initial Tablet Setup

Power on the tablet and complete Samsung's first-time wizard:

1. Choose language, region, and accept terms.
2. **Skip** WiFi setup (or connect temporarily if available — not required).
3. **Skip** Samsung account sign-in (not needed for kiosk use).
4. **Skip** Google account sign-in (Chrome still works without one).
5. Finish the wizard and reach the home screen.

---

## 2. ADB Setup on the Windows Server

> Skip this section if ADB is already working on the server.

### 2a. Install Android SDK Platform Tools

1. Download the latest Platform Tools ZIP from
   https://developer.android.com/tools/releases/platform-tools
2. Extract to `C:\tools\platform-tools` (or your preferred location).
3. Add the folder to the system PATH:
   - Open **System Properties > Advanced > Environment Variables**.
   - Under **System variables**, edit `Path` and add `C:\tools\platform-tools`.
4. Open a new terminal and verify:

```
adb version
```

You should see output like `Android Debug Bridge version 1.0.41`.

### 2b. Install the Google USB Driver

1. Download the Google USB Driver from
   https://developer.android.com/studio/run/win-usb
2. Extract to `C:\tools\usb_driver`.
3. Install via `pnputil`:

```
pnputil /add-driver C:\tools\usb_driver\android_winusb.inf /install
```

> The Samsung-specific USB driver is **not** needed. The Google driver works
> for the Tab A9+.

---

## 3. Enable Developer Options and USB Debugging on the Tablet

1. Open **Settings > About tablet**.
2. Tap **Build number** 7 times. You will see a toast message:
   "You are now a developer!"
3. Go back to **Settings > Developer options**.
4. Turn on **USB debugging**.
5. Connect the tablet to the Windows server with the **USB data cable**.
6. A prompt will appear on the tablet: *"Allow USB debugging?"*
   - Check **Always allow from this computer**.
   - Tap **Allow**.
7. On the server, verify the connection:

```
adb devices
```

You should see the tablet serial number followed by `device`. If it says
`unauthorized`, re-check the prompt on the tablet screen.

### Troubleshooting ADB connection

- If `adb devices` shows nothing, try a different USB cable. **Charge-only
  cables look identical to data cables** but do not carry data.
- If the device still does not appear, try a different USB port on the server.
- Run `adb kill-server && adb start-server` and check again.

---

## 4. Configure the Tablet via ADB

Run the setup script (Section 8) or execute each command manually:

### 4a. Screen and Power Settings

```bash
# Set screen timeout to maximum (never sleep)
adb shell settings put system screen_off_timeout 2147483647

# Stay awake while plugged in (USB + AC + wireless = bitmask 3)
adb shell settings put global stay_on_while_plugged_in 3

# Disable battery saver / power saving mode
adb shell settings put global low_power 0
```

### 4b. Kiosk and Fullscreen Settings

```bash
# Enable screen pinning (lock-to-app)
adb shell settings put secure lock_to_app_enabled 1

# Force immersive fullscreen mode for all apps (hides status bar + nav bar)
adb shell "settings put global policy_control immersive.full=*"
```

### 4c. Verify Settings

```bash
adb shell settings get system screen_off_timeout
# Expected: 2147483647

adb shell settings get global stay_on_while_plugged_in
# Expected: 3

adb shell settings get global low_power
# Expected: 0

adb shell settings get secure lock_to_app_enabled
# Expected: 1

adb shell settings get global policy_control
# Expected: immersive.full=*
```

---

## 5. Scanner Setup (Eyoyo USB Barcode/QR Scanner)

The scanner **must** be in USB HID Keyboard mode. In this mode, scanned text
is typed as keystrokes, exactly like a keyboard. The app captures these
keystrokes at the document level.

### Verify the current mode

1. Plug the scanner into a USB-A port on the hub.
2. Open Chrome on the tablet.
3. Tap the address bar so it has focus.
4. Scan any QR code or barcode.
5. **If the scanned text appears in the address bar**, the scanner is already
   in HID Keyboard mode. You are done.
6. **If the scanner beeps but nothing appears**, it is in serial/COM mode and
   must be switched.

### Switch to USB HID Keyboard mode

1. Find the Eyoyo setup manual (printed sheet that came in the box, or PDF
   from the manufacturer).
2. Locate the setup barcode labeled **"USB HID-KBW"** (or "USB Keyboard
   Emulation").
3. Scan that setup barcode with the scanner.
4. The scanner will beep to confirm the mode change.
5. Repeat the verification steps above.

> **Important**: The app uses `document.addEventListener('keydown', ...)` to
> capture scanner input. It does NOT rely on a focused input field. Android
> Chrome does not reliably pass USB HID input to hidden input elements — this
> is a known limitation (see DEC-006 in decisions-log.md).

---

## 6. Install the PWA on the Tablet

The check-in app is a Progressive Web App (PWA). It can be loaded from either
of these URLs:

| Source | URL |
|--------|-----|
| GitHub Pages (production) | `https://skinness.github.io/jtkiosk/` |
| Local dev server | `http://172.16.100.251:8080` |

Use GitHub Pages for event day. Use the local server for development/testing.

### Installation steps

1. Open **Chrome** on the tablet.
2. Navigate to the app URL.
3. Wait for the page to fully load (logo, mascot, and "Ready to scan" state).
4. Tap the **three-dot menu** (top right of Chrome).
5. Tap **"Install app"** or **"Add to Home screen"**.
6. When prompted for a name, enter: **MIF Check-In**
7. Tap **Install** / **Add**.
8. An icon named "MIF Check-In" will appear on the home screen.
9. Launch the app from the home screen icon.
10. Confirm it runs in true fullscreen — no Chrome address bar, no status bar.

> **Why PWA?** Installing as a PWA gives true fullscreen without the Chrome
> toolbar. Simply bookmarking the URL is not sufficient.

### What the PWA caches

The service worker (`sw.js`) caches:
- `index.html` — the full app (CSS and JS inlined)
- `fest.png` — festival logo
- `luigi.avif` — mascot image
- `manifest.json` — PWA manifest

Once cached, the app works entirely offline for check-ins.

---

## 7. Google Sheets Integration

Check-in data is written to a Google Sheet via a Google Apps Script webhook.

| Parameter | Value |
|-----------|-------|
| Webhook URL | `https://script.google.com/macros/s/AKfycbwnGt5TefoAcM_4t7JN1H6pCCGxiWIriCFXEktna64y3h5cY64KpGu-Ay7uANAvCGsa/exec` |
| Sheet ID | `1i-UO0LXFBq-1aN735_0yitKAxehQLgF8IdpU34fQZzw` |

Each check-in writes a row with: timestamp, name, email, ticket type, order
ID, and QR code value.

- Writes use `fetch()` with `mode: 'no-cors'` (opaque response — the client
  cannot confirm success from the response alone).
- If the network is down, writes are queued in `localStorage` and
  automatically flushed when connectivity returns.

No configuration is needed on the tablet for this — the webhook URL is
hardcoded in the app.

---

## 8. Automated Setup Script

A bash script is provided at `scripts/setup-tablet.sh` that runs all ADB
configuration commands from Section 4 automatically.

### Usage

1. Connect the tablet via USB data cable.
2. Confirm `adb devices` shows the tablet.
3. Run:

```bash
bash scripts/setup-tablet.sh
```

The script will configure all settings and verify each one.

---

## 9. Physical Assembly

1. Mount the tablet in the pedestal kiosk stand locking bracket.
2. Connect the USB-C hub to the tablet's USB-C port.
3. Plug in:
   - Ethernet cable to the hub's Ethernet port.
   - USB-C charger to the hub's PD passthrough port.
   - USB barcode scanner to a USB-A port on the hub.
4. Route cables through the pedestal stand to keep them tidy and protected.
5. Lock the bracket.

---

## 10. Testing

### Demo tickets

Print demo tickets from: `http://172.16.100.251:8080/demo-tickets.html`

Demo QR codes available:

| Code | Name |
|------|------|
| `MIF2026-1001-ROSSI` | Test attendee 1 |
| `MIF2026-1002-*` | Test attendee 2 |
| `MIF2026-1003-*` | Test attendee 3 |
| `MIF2026-1004-*` | Test attendee 4 |
| `MIF2026-1005-MARCHETTI` | Test attendee 5 |
| `TEST` | Generic test code |

### Test checklist

- [ ] Scan a demo QR code — green success screen appears
- [ ] Scan the same code again — duplicate/already-checked-in warning appears
- [ ] Unplug Ethernet — scan still works (offline mode)
- [ ] Re-plug Ethernet — queued check-ins flush to Google Sheet
- [ ] Verify rows appear in the Google Sheet
- [ ] Tap the festival logo 5 times rapidly — data resets (admin function)
- [ ] After reset, scan the same code — success screen appears again

### Admin reset

5 rapid taps on the festival logo clears all local check-in data. Use this
to reset between test runs or on event day if needed.

---

## 11. Event-Day Checklist

- [ ] Tablet is charged and mounted in stand
- [ ] USB-C hub connected: Ethernet + charger + scanner
- [ ] Ethernet cable connected to venue network
- [ ] App launched from home screen (not from Chrome)
- [ ] App shows "Ready to scan" state
- [ ] Scanner beeps and check-in works on test scan
- [ ] Google Sheet is receiving rows (if network is live)

---

## Troubleshooting

### ADB does not detect the tablet

| Symptom | Fix |
|---------|-----|
| `adb devices` shows nothing | Try a different USB cable. Charge-only cables will not work. |
| `adb devices` shows `unauthorized` | Check the tablet screen for the "Allow USB debugging" prompt. Tap Allow. |
| Device appears then disappears | Run `adb kill-server && adb start-server`. Try a different USB port. |
| Driver not found | Re-install the Google USB driver: `pnputil /add-driver C:\tools\usb_driver\android_winusb.inf /install` |

### Scanner does not produce text

| Symptom | Fix |
|---------|-----|
| Scanner beeps but no text appears in Chrome | Scanner is in serial mode. Scan the "USB HID-KBW" barcode from the Eyoyo manual to switch to keyboard mode. |
| Scanner does not beep or light up | Check that it is plugged into a USB-A port on the hub, not directly into the tablet. Try a different USB-A port. |
| Text appears in Chrome address bar but app does not react | The app may not be installed as a PWA (running in a regular Chrome tab). Re-install via Add to Home Screen. |

### App / display issues

| Symptom | Fix |
|---------|-----|
| Chrome toolbar visible at top | The app is running in a browser tab, not as an installed PWA. Remove the bookmark and re-install: three-dot menu > Install app. |
| Status bar or navigation bar visible | Re-run: `adb shell "settings put global policy_control immersive.full=*"` |
| Screen turns off after a while | Re-run: `adb shell settings put system screen_off_timeout 2147483647` and `adb shell settings put global stay_on_while_plugged_in 3` |
| App shows blank/white screen | Clear Chrome cache: Settings > Apps > Chrome > Storage > Clear cache. Then reopen the PWA. |

### Network issues

| Symptom | Fix |
|---------|-----|
| No Ethernet icon in status bar | Check that the Ethernet cable is firmly seated in the hub. Try a different cable. Verify the hub has power (PD charger connected). |
| App works but Google Sheet has no rows | Check that the webhook URL is correct (see Section 7). Check the Apps Script execution log for errors. Offline writes queue in localStorage and flush when network returns. |
| First USB-C adapter did not work | Not all USB-C hubs are compatible. The replacement hub worked. If a new hub does not provide Ethernet, try a different brand/model. |

### Chrome quirks on Android

- **file:// protocol blocks loading separate JS/CSS files.** This is why the
  app bundles everything into a single `index.html`. Do not try to load the
  app from `file:///sdcard/kiosk/index.html` with separate JS files — it will
  fail silently.
- **USB HID input does not reliably go to focused input fields.** The app uses
  a document-level `keydown` listener instead. Do not refactor to use a hidden
  input element — it will break on Android.
