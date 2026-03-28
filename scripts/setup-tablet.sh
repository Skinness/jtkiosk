#!/usr/bin/env bash
# ============================================================================
# setup-tablet.sh — Memphis Italian Festival Kiosk Tablet Configuration
# ============================================================================
#
# Configures a Samsung Galaxy Tab A9+ for kiosk use via ADB.
# Run this from the Windows server (Git Bash / WSL / MSYS2) with the tablet
# connected via USB data cable.
#
# Prerequisites:
#   - ADB installed and on PATH (C:\tools\platform-tools)
#   - Google USB driver installed
#   - USB debugging enabled on tablet (Settings > Developer options)
#   - Tablet connected via USB data cable (not charge-only)
#
# Usage:
#   bash scripts/setup-tablet.sh
#
# ============================================================================

set -euo pipefail

# --- Colors for output ---
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

passed=0
failed=0

info()  { echo -e "${GREEN}[INFO]${NC}  $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC}  $*"; }
error() { echo -e "${RED}[FAIL]${NC}  $*"; }

# --- Verify ADB is available ---
if ! command -v adb &>/dev/null; then
    error "ADB not found on PATH. Install Android SDK Platform Tools and add to PATH."
    exit 1
fi

# --- Check that exactly one device is connected ---
device_count=$(adb devices | grep -cw "device" || true)
# Subtract 1 for the header line that also contains "device"
# Actually, grep -w "device" on `adb devices` output matches the word "device"
# in the status column. The header says "List of devices attached" which won't
# match because "device" is not a standalone word after "attached".
# But let's be safe and use a more precise pattern.
device_count=$(adb devices | tail -n +2 | grep -c "device$" || true)

if [ "$device_count" -eq 0 ]; then
    error "No device found. Check USB cable and USB debugging."
    echo ""
    echo "Troubleshooting:"
    echo "  1. Is the tablet connected with a DATA cable (not charge-only)?"
    echo "  2. Is USB debugging enabled? (Settings > Developer options)"
    echo "  3. Did you tap 'Allow' on the USB debugging prompt on the tablet?"
    echo "  4. Try: adb kill-server && adb start-server"
    exit 1
elif [ "$device_count" -gt 1 ]; then
    warn "Multiple devices detected. This script will configure ALL connected devices."
    echo "Connected devices:"
    adb devices | tail -n +2 | grep "device$"
    echo ""
    read -p "Continue? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 0
    fi
fi

info "Device detected:"
adb devices | tail -n +2 | grep "device$"
echo ""

# ============================================================================
# CONFIGURATION
# ============================================================================

info "Applying kiosk configuration..."
echo ""

# --- Screen timeout: set to maximum value (never sleep) ---
info "Setting screen timeout to maximum (never sleep)..."
adb shell settings put system screen_off_timeout 2147483647

# --- Stay awake while charging ---
# Value 3 = stay awake on USB (1) + AC (2) power. Bitmask: BIT_USB | BIT_AC.
info "Enabling stay-awake while charging (USB + AC)..."
adb shell settings put global stay_on_while_plugged_in 3

# --- Disable power saving mode ---
# Prevents Android from throttling the app or dimming the screen.
info "Disabling power saving mode..."
adb shell settings put global low_power 0

# --- Enable screen pinning (lock-to-app) ---
# Allows pinning the PWA so the user cannot navigate away.
info "Enabling screen pinning..."
adb shell settings put secure lock_to_app_enabled 1

# --- Immersive fullscreen for all apps ---
# Hides the Android status bar and navigation bar for every app.
info "Setting immersive fullscreen mode for all apps..."
adb shell "settings put global policy_control immersive.full=*"

echo ""

# ============================================================================
# VERIFICATION
# ============================================================================

info "Verifying settings..."
echo ""

verify() {
    local label="$1"
    local namespace="$2"
    local key="$3"
    local expected="$4"

    actual=$(adb shell settings get "$namespace" "$key" | tr -d '\r')

    if [ "$actual" = "$expected" ]; then
        echo -e "  ${GREEN}PASS${NC}  $label = $actual"
        ((passed++))
    else
        echo -e "  ${RED}FAIL${NC}  $label: expected '$expected', got '$actual'"
        ((failed++))
    fi
}

verify "screen_off_timeout"        system  screen_off_timeout        2147483647
verify "stay_on_while_plugged_in"  global  stay_on_while_plugged_in  3
verify "low_power"                 global  low_power                 0
verify "lock_to_app_enabled"       secure  lock_to_app_enabled       1
verify "policy_control"            global  policy_control            "immersive.full=*"

echo ""

# ============================================================================
# DEVICE INFO
# ============================================================================

info "Device info:"
echo "  Model:           $(adb shell getprop ro.product.model | tr -d '\r')"
echo "  Android version: $(adb shell getprop ro.build.version.release | tr -d '\r')"
echo "  Serial:          $(adb shell getprop ro.serialno | tr -d '\r')"
echo "  Battery:         $(adb shell dumpsys battery | grep level | awk '{print $2}' | tr -d '\r')%"
echo ""

# ============================================================================
# SUMMARY
# ============================================================================

if [ "$failed" -eq 0 ]; then
    info "All $passed settings verified. Tablet is configured for kiosk use."
    echo ""
    echo "Next steps:"
    echo "  1. Open Chrome on the tablet"
    echo "  2. Navigate to https://skinness.github.io/jtkiosk/"
    echo "  3. Tap three-dot menu > Install app"
    echo "  4. Name it 'MIF Check-In'"
    echo "  5. Launch from the home screen icon"
    echo "  6. Connect the USB scanner and test a QR code scan"
    echo ""
    echo "See docs/TABLET-SETUP-GUIDE.md for the full guide."
else
    error "$failed of $((passed + failed)) settings failed verification."
    echo "Re-run this script or apply the failed settings manually."
    exit 1
fi
