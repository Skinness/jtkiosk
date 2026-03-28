# feature-kiosk-mode

## Purpose
Lock down the Samsung Tab A9+ so it runs only the check-in app. Prevent users from exiting, accessing settings, or doing anything other than checking in.

## Requirements
- [ ] ADB deployment script (push all files to /sdcard/kiosk/)
- [ ] Chrome fullscreen kiosk launch command
- [ ] Samsung Knox kiosk mode configuration
- [ ] Auto-launch on boot
- [ ] Disable navigation bar, status bar, notifications
- [ ] Prevent back/home button from exiting
- [ ] Auto-restart app if Chrome crashes

## Hardware
- Samsung Galaxy Tab A9+ (SM-X210, Android 14)
- ADB serial: R9KY7015W1D
- ADB path: C:\tools\platform-tools

## Output Files
- scripts/deploy.sh — push files to tablet
- scripts/kiosk-setup.sh — Knox/kiosk configuration commands
