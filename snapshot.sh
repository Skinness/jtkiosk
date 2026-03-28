#!/bin/bash
# snapshot.sh — Save session state for handoff
# Usage: ./snapshot.sh [--quick] [notes]

TIMESTAMP=$(date +"%Y-%m-%d %H:%M")
QUICK=false

if [ "$1" == "--quick" ]; then
    QUICK=true
    shift
fi

NOTES="${@:-No notes provided}"

echo "=== Session Snapshot — $TIMESTAMP ==="

# Capture current file state
echo ""
echo "## Files Modified This Session"
find . -name "*.html" -o -name "*.css" -o -name "*.js" -o -name "*.md" | sort

# Capture progress
echo ""
echo "## Current Progress"
cat PROGRESS.md 2>/dev/null || echo "No PROGRESS.md found"

if [ "$QUICK" = false ]; then
    # Generate SESSION_NEXT.md for next session handoff
    cat > SESSION_NEXT.md << NEXTEOF
# Session Handoff — Generated $TIMESTAMP

## Previous Session Notes
$NOTES

## Quick Start
1. Read CLAUDE.md for project rules
2. Read PROJECT_PLAN.md for roadmap
3. Read PROGRESS.md for current state
4. Check docs/decisions-log.md for context on past decisions

## Current State
$(cat PROGRESS.md 2>/dev/null)

## Files on Tablet
\`\`\`
/sdcard/kiosk/
├── index.html
├── styles.css
├── app.js
├── api.js
├── fest.png
└── luigi.avif
\`\`\`

## To Deploy Updates
\`\`\`bash
export PATH="/c/tools/platform-tools:\$PATH"
adb push D:\\projects\\2026\\jtkoisk\\index.html //sdcard/kiosk/
adb push D:\\projects\\2026\\jtkoisk\\styles.css //sdcard/kiosk/
adb push D:\\projects\\2026\\jtkoisk\\app.js //sdcard/kiosk/
adb push D:\\projects\\2026\\jtkoisk\\api.js //sdcard/kiosk/
\`\`\`

## Pending Questions for User
- Google Sheet API endpoint URL
- Eventbrite API endpoint and token
NEXTEOF

    echo ""
    echo "SESSION_NEXT.md generated — paste into next session for full context."
fi

echo ""
echo "Snapshot complete."
