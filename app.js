// app.js — Core Check-In Logic & Scanner Handler
// Memphis Italian Festival Kiosk Check-In App
// Depends on: api.js (must be loaded first for loadParticipants, writeToSheet)

'use strict';

// ============================================
// CONFIG — Update these for your event
// ============================================
var CONFIG = {
    SHEET_API_URL: 'https://script.google.com/macros/s/AKfycbwnGt5TefoAcM_4t7JN1H6pCCGxiWIriCFXEktna64y3h5cY64KpGu-Ay7uANAvCGsa/exec',
    EVENTBRITE_API_URL: '',      // Eventbrite attendees endpoint
    EVENTBRITE_TOKEN: '',        // Eventbrite OAuth token
    RESULT_DISPLAY_TIME: 3000,   // How long result overlay stays visible (ms)
    SCANNER_SUBMIT_KEY: 'Enter', // HID scanner sends this after barcode data
};

// ============================================
// STATE
// ============================================
var participants = {};           // Keyed by QR code / barcode value
var checkedIn = new Set();       // Codes that have been checked in this session
let lastScanTime = 0;            // Timestamp of last processed scan (debounce)
let resultTimeout = null;        // Handle for auto-dismiss timer
let isProcessing = false;        // Lock to prevent concurrent scan handling

const SCAN_DEBOUNCE_MS = 1000;   // Ignore duplicate scans within this window
const CHECKED_IN_KEY = 'checkedIn';

// ============================================
// DOM REFERENCES
// ============================================
const scanInput = document.getElementById('scanInput');
const scanPrompt = document.getElementById('scanPrompt');
const loadingEl = document.getElementById('loading');
const resultOverlay = document.getElementById('resultOverlay');
const resultIcon = document.getElementById('resultIcon');
const resultName = document.getElementById('resultName');
const resultMessage = document.getElementById('resultMessage');
const resultTime = document.getElementById('resultTime');
const connectionDot = document.getElementById('connectionDot');
const connectionStatus = document.getElementById('connectionStatus');
const checkedInCount = document.getElementById('checkedInCount');
const totalCount = document.getElementById('totalCount');


// ============================================
// SCANNER INPUT HANDLING
// ============================================

/**
 * Keep focus on the hidden input at all times.
 * The USB HID scanner types into whatever has focus — if focus drifts,
 * keystrokes are lost. Belt-and-suspenders: interval + event listeners.
 */
function ensureFocus() {
    if (document.activeElement !== scanInput) {
        scanInput.focus();
    }
}

document.addEventListener('click', ensureFocus);
document.addEventListener('touchstart', ensureFocus);
setInterval(ensureFocus, 1000);

scanInput.addEventListener('keydown', (e) => {
    if (e.key !== CONFIG.SCANNER_SUBMIT_KEY) return;
    e.preventDefault();

    const code = scanInput.value.trim();
    scanInput.value = '';

    if (code.length === 0) return;

    // Guard against garbled / malicious input from scanner
    if (code.length > 200) {
        console.warn('[scan] Ignoring oversized input:', code.length, 'chars');
        return;
    }

    // Debounce rapid scans — scanners sometimes fire twice
    const now = Date.now();
    if (now - lastScanTime < SCAN_DEBOUNCE_MS) {
        console.log('[scan] Debounced duplicate scan:', code);
        return;
    }
    lastScanTime = now;

    handleScan(code);
});


// ============================================
// CHECK-IN FLOW
// ============================================

async function handleScan(code) {
    if (isProcessing) {
        console.log('[scan] Ignored — already processing a scan');
        return;
    }
    isProcessing = true;

    console.log('[scan] Processing:', code);

    // Transition to loading state
    scanPrompt.style.display = 'none';
    loadingEl.classList.add('loading--active');

    // Brief pause so the user sees the loading spinner (feels responsive)
    await new Promise(r => setTimeout(r, 400));

    loadingEl.classList.remove('loading--active');

    // --- Lookup ---
    const participant = participants[code];

    if (!participant) {
        showResult('error', 'Not Found', 'QR code not recognized', 'Please see a volunteer for help');
        return;
    }

    if (checkedIn.has(code)) {
        showResult('already', participant.name, 'Already checked in', participant.ticket);
        return;
    }

    // --- Success: record the check-in ---
    checkedIn.add(code);
    saveCheckedIn();
    updateStats();

    // Fire-and-forget: don't block the UI on the sheet write
    writeToSheet(participant, code);

    showResult('success', `Welcome, ${participant.name}!`, "You're checked in — enjoy the festival!", participant.ticket);
}


// ============================================
// UI — Result Overlay
// ============================================

function showResult(type, name, message, detail) {
    // Set overlay style based on result type
    resultOverlay.className = `result-overlay result-overlay--active result-overlay--${type}`;

    const icons = { success: '\uD83C\uDF89', already: '\u26A0\uFE0F', error: '\u274C' };
    resultIcon.textContent = icons[type] || '\u2753';
    resultName.textContent = name;
    resultMessage.textContent = message;
    resultTime.textContent = detail || '';

    // Clear any pending auto-dismiss
    if (resultTimeout) {
        clearTimeout(resultTimeout);
    }

    resultTimeout = setTimeout(dismissResult, CONFIG.RESULT_DISPLAY_TIME);
}

function dismissResult() {
    resultOverlay.classList.remove('result-overlay--active');
    scanPrompt.style.display = '';
    isProcessing = false;
    ensureFocus();
}


// ============================================
// UI — Stats & Connection
// ============================================

function updateStats() {
    checkedInCount.textContent = checkedIn.size;
    totalCount.textContent = Object.keys(participants).length;
}

function updateConnection() {
    const online = navigator.onLine;
    connectionDot.className = `stats-bar__dot ${online ? 'stats-bar__dot--online' : 'stats-bar__dot--offline'}`;
    connectionStatus.textContent = online ? 'Connected' : 'Offline';
}


// ============================================
// PERSISTENCE
// ============================================

function saveCheckedIn() {
    try {
        localStorage.setItem(CHECKED_IN_KEY, JSON.stringify([...checkedIn]));
    } catch (e) {
        console.error('[state] Failed to save check-in state (storage full?):', e);
    }
}

function restoreCheckedIn() {
    const saved = localStorage.getItem(CHECKED_IN_KEY);
    if (!saved) return;

    try {
        const arr = JSON.parse(saved);
        if (Array.isArray(arr)) {
            checkedIn = new Set(arr);
        }
    } catch (e) {
        console.error('[state] Failed to restore check-in state:', e);
    }
}


// ============================================
// INIT
// ============================================

window.addEventListener('load', async () => {
    restoreCheckedIn();
    try {
        await loadParticipants();
    } catch (e) {
        console.error('[app] Failed to load participants:', e);
    }
    if (!CONFIG.EVENTBRITE_API_URL || !CONFIG.SHEET_API_URL) {
        console.warn('[app] CONFIG incomplete — running in demo/offline mode');
    }
    updateStats();
    updateConnection();

    // Poll connection status — wired Ethernet can be flaky with USB-C hubs
    setInterval(updateConnection, 5000);

    ensureFocus();
    console.log('[app] Kiosk ready. Waiting for scans...');
});

window.addEventListener('online', updateConnection);
window.addEventListener('offline', updateConnection);


// ============================================
// ADMIN — Hidden Reset Gesture (5 rapid taps on logo)
// ============================================

(function initAdminReset() {
    const logo = document.getElementById('adminLogo');
    if (!logo) return;

    let tapCount = 0;
    let tapTimer = null;
    const TAP_THRESHOLD = 5;
    const TAP_WINDOW_MS = 2000;

    logo.addEventListener('click', (e) => {
        e.stopPropagation(); // Prevent ensureFocus from stealing focus prematurely
        tapCount++;

        if (tapCount === 1) {
            tapTimer = setTimeout(() => { tapCount = 0; }, TAP_WINDOW_MS);
        }

        if (tapCount >= TAP_THRESHOLD) {
            clearTimeout(tapTimer);
            tapCount = 0;
            adminReset();
        }
    });

    function adminReset() {
        checkedIn.clear();
        localStorage.removeItem('checkedIn');
        localStorage.removeItem('writeQueue');
        updateStats();
        showResult('success', 'Admin Reset', 'All check-in data has been cleared', 'Ready for a fresh start');
        console.log('[admin] Reset performed — checkedIn and writeQueue cleared');
    }
})();
