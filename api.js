// api.js — Eventbrite & Google Sheet Integration
// Memphis Italian Festival Kiosk Check-In App
// All external API communication lives here, isolated from UI logic.
//
// Implicit dependencies (globals declared in app.js):
//   - CONFIG       — event-specific settings (API URLs, tokens, timings)
//   - participants  — shared participant map, keyed by QR/barcode value
// This is safe because all functions here are only called after the
// window 'load' event, at which point app.js has already executed and
// both globals are fully initialized.

'use strict';

// ============================================
// EVENTBRITE — Load Participant Data
// ============================================

/**
 * Fetches participant list, preferring cache for offline-first behavior.
 * Returns participant count after population.
 */
async function loadParticipants() {
    const cacheKey = 'participants';

    // Restore from localStorage first — the tablet may have no network at boot
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
        try {
            const parsed = JSON.parse(cached);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                Object.assign(participants, parsed);
                console.log(`[api] Restored ${Object.keys(parsed).length} participants from cache`);
            } else {
                console.warn('[api] Cached participant data has unexpected shape, ignoring');
                localStorage.removeItem(cacheKey);
            }
        } catch (e) {
            console.error('[api] Cache parse error, clearing bad data:', e);
            localStorage.removeItem(cacheKey);
        }
    }

    // If Eventbrite API is configured, attempt a fresh pull
    if (CONFIG.EVENTBRITE_API_URL) {
        try {
            const headers = CONFIG.EVENTBRITE_TOKEN
                ? { 'Authorization': `Bearer ${CONFIG.EVENTBRITE_TOKEN}` }
                : {};
            const resp = await fetch(CONFIG.EVENTBRITE_API_URL, { headers });

            if (!resp.ok) {
                throw new Error(`HTTP ${resp.status}: ${resp.statusText}`);
            }

            const data = await resp.json();
            parseEventbriteResponse(data);
        } catch (e) {
            console.warn('[api] Eventbrite fetch failed, using cache:', e.message);
        }
    }

    // Fall back to demo data when there's nothing else (dev/testing)
    if (Object.keys(participants).length === 0) {
        loadDemoData();
    }

    return Object.keys(participants).length;
}

/**
 * Normalizes Eventbrite API response into our participants map.
 * Handles both paginated /attendees wrapper and flat array formats.
 */
function parseEventbriteResponse(data) {
    const attendees = data.attendees || data;

    if (!Array.isArray(attendees)) {
        console.warn('[api] Unexpected Eventbrite response shape — expected array');
        return;
    }

    attendees.forEach(a => {
        // Eventbrite uses barcode as the scannable ID
        const id = a.barcode || a.id || a.order_id;
        if (!id) return;

        participants[id] = {
            name: a.name || `${a.first_name || ''} ${a.last_name || ''}`.trim(),
            email: a.email || a.profile?.email || '',
            ticket: a.ticket_class_name || a.ticket_type || 'General Admission',
            orderId: a.order_id || a.id,
        };
    });

    try {
        localStorage.setItem('participants', JSON.stringify(participants));
    } catch (e) {
        console.error('[api] Failed to cache participants (storage full?):', e);
    }
    console.log(`[api] Loaded ${attendees.length} attendees from Eventbrite`);
}

function loadDemoData() {
    const demo = {
        'MIF2026-1001-ROSSI': { name: 'Maria Rossi', email: 'maria.rossi@example.com', ticket: 'General Admission', orderId: '1001' },
        'MIF2026-1002-CONTI': { name: 'Giuseppe Conti', email: 'giuseppe.conti@example.com', ticket: 'VIP', orderId: '1002' },
        'MIF2026-1003-DELUCA': { name: 'Francesca DeLuca', email: 'francesca.deluca@example.com', ticket: 'General Admission', orderId: '1003' },
        'MIF2026-1004-BIANCHI': { name: 'Antonio Bianchi', email: 'antonio.bianchi@example.com', ticket: 'VIP', orderId: '1004' },
        'MIF2026-1005-MARCHETTI': { name: 'Sofia Marchetti', email: 'sofia.marchetti@example.com', ticket: 'Family Pass', orderId: '1005' },
        'TEST': { name: 'Test Guest', email: 'test@example.com', ticket: 'Staff', orderId: '0000' },
    };
    Object.assign(participants, demo);
    console.log('[api] Loaded demo data — configure EVENTBRITE_API_URL for real participants');
}


// ============================================
// GOOGLE SHEET — Write Check-In Records
// ============================================

const WRITE_QUEUE_KEY = 'writeQueue';
const MAX_RETRIES = 3;
const MAX_QUEUE_SIZE = 500;

/**
 * Posts a check-in record to the Google Sheet.
 * If offline or API fails, queues the write for later.
 */
async function writeToSheet(participant, code) {
    const payload = {
        name: participant.name,
        email: participant.email,
        ticket: participant.ticket,
        orderId: participant.orderId,
        qrCode: code,
        checkedInAt: new Date().toISOString(),
    };

    if (!CONFIG.SHEET_API_URL) {
        console.log('[api] Sheet API not configured, skipping write');
        return;
    }

    if (!navigator.onLine) {
        enqueueWrite(payload);
        return;
    }

    const success = await postWithRetry(payload);
    if (!success) {
        enqueueWrite(payload);
    }
}

/**
 * POST with exponential backoff. Returns true on success.
 * Delays: ~500ms, ~1000ms, ~2000ms between attempts.
 */
async function postWithRetry(payload) {
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        try {
            // Google Apps Script redirects (302) on POST — use no-cors
            // to avoid CORS preflight issues. Response is opaque but the
            // write still goes through.
            const resp = await fetch(CONFIG.SHEET_API_URL, {
                method: 'POST',
                body: JSON.stringify(payload),
                mode: 'no-cors',
            });

            // no-cors gives opaque response (status 0) — treat as success
            console.log(`[api] Sheet write sent: ${payload.name}`);
            return true;

            console.warn(`[api] Sheet write HTTP ${resp.status} (attempt ${attempt + 1}/${MAX_RETRIES})`);
        } catch (e) {
            console.warn(`[api] Sheet write error (attempt ${attempt + 1}/${MAX_RETRIES}):`, e.message);
        }

        // Exponential backoff before next attempt
        if (attempt < MAX_RETRIES - 1) {
            await sleep(500 * Math.pow(2, attempt));
        }
    }

    console.error(`[api] Sheet write failed after ${MAX_RETRIES} attempts: ${payload.name}`);
    return false;
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}


// ============================================
// OFFLINE WRITE QUEUE
// ============================================

function enqueueWrite(payload) {
    const queue = getWriteQueue();
    if (queue.length >= MAX_QUEUE_SIZE) {
        console.error('[api] Write queue full, dropping oldest entry');
        queue.shift();
    }
    queue.push(payload);
    try {
        localStorage.setItem(WRITE_QUEUE_KEY, JSON.stringify(queue));
    } catch (e) {
        console.error('[api] Failed to persist write queue (storage full?):', e);
    }
    console.log(`[api] Queued write for ${payload.name} (${queue.length} pending)`);
}

function getWriteQueue() {
    try {
        return JSON.parse(localStorage.getItem(WRITE_QUEUE_KEY)) || [];
    } catch {
        return [];
    }
}

/**
 * Drains the offline queue when connectivity returns.
 * Processes sequentially to avoid hammering the endpoint.
 */
async function flushWriteQueue() {
    const queue = getWriteQueue();
    if (queue.length === 0) return;

    console.log(`[api] Flushing ${queue.length} queued writes...`);
    const remaining = [];

    for (const payload of queue) {
        const ok = await postWithRetry(payload);
        if (!ok) {
            remaining.push(payload);
        }
    }

    try {
        localStorage.setItem(WRITE_QUEUE_KEY, JSON.stringify(remaining));
    } catch (e) {
        console.error('[api] Failed to persist remaining queue (storage full?):', e);
    }

    if (remaining.length > 0) {
        console.warn(`[api] ${remaining.length} writes still pending after flush`);
    } else {
        console.log('[api] Write queue fully flushed');
    }
}


// ============================================
// CONNECTION MONITORING
// ============================================

function isOnline() {
    return navigator.onLine;
}

// Flush queued writes when we come back online
window.addEventListener('online', () => {
    console.log('[api] Connection restored, flushing queue...');
    flushWriteQueue();
});
