const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

const TICKETS = [
    { id: 1001, name: 'Maria Rossi', barcode: 'MIF2026-1001-ROSSI', ticket_type: 'General Admission' },
    { id: 1002, name: 'Giuseppe Conti', barcode: 'MIF2026-1002-CONTI', ticket_type: 'VIP' },
    { id: 1003, name: 'Francesca DeLuca', barcode: 'MIF2026-1003-DELUCA', ticket_type: 'General Admission' },
    { id: 1004, name: 'Antonio Bianchi', barcode: 'MIF2026-1004-BIANCHI', ticket_type: 'VIP' },
    { id: 1005, name: 'Sofia Marchetti', barcode: 'MIF2026-1005-MARCHETTI', ticket_type: 'Family Pass' },
    { id: 0, name: 'Test Guest', barcode: 'TEST', ticket_type: 'Staff' },
];

async function generateHTML() {
    let html = `<!DOCTYPE html>
<html>
<head>
<title>MIF Demo Tickets</title>
<style>
    @page { size: letter; margin: 0.5in; }
    body { font-family: Arial, sans-serif; margin: 0; padding: 0.5in; }
    .tickets { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .ticket {
        border: 2px solid #009246;
        border-radius: 10px;
        padding: 15px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        page-break-inside: avoid;
    }
    .ticket-info { flex: 1; }
    .ticket-header {
        background: #009246;
        color: white;
        padding: 5px 10px;
        border-radius: 5px;
        font-size: 11px;
        font-weight: bold;
        display: inline-block;
        margin-bottom: 8px;
    }
    .ticket-name { font-size: 18px; font-weight: bold; margin: 5px 0; }
    .ticket-type { font-size: 12px; color: #CE2B37; font-weight: bold; }
    .ticket-type.vip { color: #CE2B37; }
    .ticket-type.ga { color: #009246; }
    .ticket-barcode { font-family: monospace; font-size: 9px; color: #666; margin-top: 8px; }
    .ticket-qr { flex-shrink: 0; margin-left: 15px; }
    .ticket-qr img { width: 120px; height: 120px; }
    h1 { text-align: center; color: #1a1a2e; margin-bottom: 20px; }
    .instructions {
        text-align: center; font-size: 12px; color: #666;
        margin-bottom: 20px; font-style: italic;
    }
</style>
</head>
<body>
<h1>Memphis Italian Festival — Demo Tickets</h1>
<p class="instructions">Scan these QR codes at the kiosk to test check-in</p>
<div class="tickets">`;

    for (const ticket of TICKETS) {
        const qrDataUrl = await QRCode.toDataURL(ticket.barcode, {
            width: 240,
            margin: 1,
            color: { dark: '#1a1a2e', light: '#ffffff' },
        });

        const typeClass = ticket.ticket_type === 'VIP' ? 'vip' : 'ga';

        html += `
    <div class="ticket">
        <div class="ticket-info">
            <div class="ticket-header">Memphis Italian Festival 2026</div>
            <div class="ticket-type ${typeClass}">${ticket.ticket_type.toUpperCase()}</div>
            <div class="ticket-name">${ticket.name}</div>
            <div class="ticket-barcode">${ticket.barcode}</div>
        </div>
        <div class="ticket-qr">
            <img src="${qrDataUrl}" alt="QR: ${ticket.barcode}">
        </div>
    </div>`;
    }

    html += `
</div>
</body>
</html>`;

    return html;
}

async function main() {
    const html = await generateHTML();
    const outPath = path.join(__dirname, '..', 'demo-tickets.html');
    fs.writeFileSync(outPath, html);
    console.log(`Tickets saved to ${outPath}`);
    console.log('Open in browser and print to HP printer (Ctrl+P)');
}

main().catch(console.error);
