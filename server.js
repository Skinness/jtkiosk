/**
 * Memphis Italian Festival — Kiosk Check-In Server
 *
 * Port of the Pi's FastAPI backend to Node/Express.
 * Scanner connects to THIS server (not the tablet).
 * Tablet connects via Ethernet and displays the UI.
 * WebSocket pushes scan results to the tablet in real time.
 */

const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const path = require('path');
const fs = require('fs');

const PORT = 8080;
const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

app.use(express.json());

// ============================================
// STATIC FILES
// ============================================
app.use(express.static(path.join(__dirname)));

// ============================================
// IN-MEMORY STATE
// ============================================
let attendees = {};

function loadDemoAttendees() {
    attendees = {
        'MIF2026-1001-ROSSI': {
            id: 1001, name: 'Maria Rossi', email: 'maria.rossi@example.com',
            barcode: 'MIF2026-1001-ROSSI', ticket_type: 'General Admission',
            checked_in: false, checked_in_time: null
        },
        'MIF2026-1002-CONTI': {
            id: 1002, name: 'Giuseppe Conti', email: 'giuseppe.conti@example.com',
            barcode: 'MIF2026-1002-CONTI', ticket_type: 'VIP',
            checked_in: false, checked_in_time: null
        },
        'MIF2026-1003-DELUCA': {
            id: 1003, name: 'Francesca DeLuca', email: 'francesca.deluca@example.com',
            barcode: 'MIF2026-1003-DELUCA', ticket_type: 'General Admission',
            checked_in: false, checked_in_time: null
        },
        'MIF2026-1004-BIANCHI': {
            id: 1004, name: 'Antonio Bianchi', email: 'antonio.bianchi@example.com',
            barcode: 'MIF2026-1004-BIANCHI', ticket_type: 'VIP',
            checked_in: false, checked_in_time: null
        },
        'MIF2026-1005-MARCHETTI': {
            id: 1005, name: 'Sofia Marchetti', email: 'sofia.marchetti@example.com',
            barcode: 'MIF2026-1005-MARCHETTI', ticket_type: 'Family Pass',
            checked_in: false, checked_in_time: null
        },
        'TEST': {
            id: 0, name: 'Test Guest', email: 'test@example.com',
            barcode: 'TEST', ticket_type: 'Staff',
            checked_in: false, checked_in_time: null
        },
    };
    console.log(`[server] Loaded ${Object.keys(attendees).length} demo attendees`);
}

// ============================================
// GOOGLE SHEETS WEBHOOK
// ============================================
const SHEET_API_URL = 'https://script.google.com/macros/s/AKfycbwnGt5TefoAcM_4t7JN1H6pCCGxiWIriCFXEktna64y3h5cY64KpGu-Ay7uANAvCGsa/exec';

async function logToSheet(event, attendee) {
    if (!SHEET_API_URL) return;
    try {
        await fetch(SHEET_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                checkedInAt: new Date().toISOString(),
                name: attendee ? attendee.name : '',
                email: attendee ? attendee.email : '',
                ticket: attendee ? attendee.ticket_type : '',
                orderId: attendee ? String(attendee.id) : '',
                qrCode: attendee ? attendee.barcode : '',
                event: event,
            }),
        });
        console.log(`[sheets] Logged: ${event} ${attendee ? attendee.name : ''}`);
    } catch (e) {
        console.error(`[sheets] Write failed: ${e.message}`);
    }
}

// ============================================
// WEBSOCKET — broadcast to all tablet clients
// ============================================
function broadcast(message) {
    const payload = JSON.stringify(message);
    wss.clients.forEach(client => {
        if (client.readyState === 1) {  // OPEN
            client.send(payload);
        }
    });
}

wss.on('connection', (ws) => {
    console.log(`[ws] Client connected (${wss.clients.size} total)`);
    // Send current stats on connect
    ws.send(JSON.stringify({
        event: 'init',
        stats: getStats(),
        attendees: Object.values(attendees),
    }));

    ws.on('close', () => {
        console.log(`[ws] Client disconnected (${wss.clients.size} remain)`);
    });
});

function getStats() {
    const total = Object.keys(attendees).length;
    const checked_in = Object.values(attendees).filter(a => a.checked_in).length;
    return { total, checked_in, remaining: total - checked_in };
}

// ============================================
// API ROUTES
// ============================================

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', attendees_loaded: Object.keys(attendees).length, timestamp: new Date().toISOString() });
});

app.get('/api/stats', (req, res) => {
    res.json(getStats());
});

app.get('/api/attendees', (req, res) => {
    res.json(Object.values(attendees));
});

// Main scan endpoint — scanner POSTs barcode here
app.post('/api/scan', (req, res) => {
    const barcode = (req.body.barcode || '').trim();
    console.log(`[scan] Received: '${barcode}'`);

    if (!barcode) {
        return res.json({ status: 'invalid', message: 'Empty barcode received.', attendee: null });
    }

    const attendee = attendees[barcode];

    if (!attendee) {
        console.log(`[scan] Not found: '${barcode}'`);
        broadcast({ event: 'scan_invalid', barcode });
        logToSheet('scan_invalid', null);
        return res.json({ status: 'invalid', message: `Barcode '${barcode}' not found.`, attendee: null });
    }

    if (attendee.checked_in) {
        console.log(`[scan] Duplicate: ${attendee.name}`);
        broadcast({ event: 'scan_duplicate', attendee });
        logToSheet('scan_duplicate', attendee);
        return res.json({ status: 'duplicate', message: `${attendee.name} already checked in.`, attendee });
    }

    // SUCCESS
    attendee.checked_in = true;
    attendee.checked_in_time = new Date().toISOString();
    console.log(`[scan] SUCCESS: ${attendee.name} (${attendee.ticket_type})`);

    broadcast({ event: 'scan_success', attendee, stats: getStats() });
    logToSheet('scan_success', attendee);

    return res.json({ status: 'success', message: `Welcome, ${attendee.name}!`, attendee });
});

// Reset all check-ins
app.post('/api/reset', (req, res) => {
    loadDemoAttendees();
    broadcast({ event: 'reset', stats: getStats() });
    console.log('[server] All check-in state reset');
    res.json({ status: 'ok', message: 'All attendees reset.' });
});

// ============================================
// START
// ============================================
loadDemoAttendees();

server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n  Memphis Italian Festival — Kiosk Server`);
    console.log(`  UI:  http://172.16.100.251:${PORT}`);
    console.log(`  API: http://172.16.100.251:${PORT}/api/scan`);
    console.log(`  WS:  ws://172.16.100.251:${PORT}\n`);
});
