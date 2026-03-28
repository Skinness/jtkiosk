#!/bin/bash
# new-feature.sh — Scaffold a new feature folder
# Usage: ./new-feature.sh feature-name

if [ -z "$1" ]; then
    echo "Usage: ./new-feature.sh <feature-name>"
    echo "Example: ./new-feature.sh feature-admin-panel"
    exit 1
fi

FEATURE_NAME="$1"
FEATURE_DIR="features/$FEATURE_NAME"

if [ -d "$FEATURE_DIR" ]; then
    echo "Feature '$FEATURE_NAME' already exists!"
    exit 1
fi

mkdir -p "$FEATURE_DIR"/{implementation,tests,scripts}

cat > "$FEATURE_DIR/CONTEXT.md" << EOF
# $FEATURE_NAME

## Purpose
[Describe what this feature does and why]

## Requirements
- [ ] Requirement 1
- [ ] Requirement 2

## Dependencies
- [List other features this depends on]

## Files
- implementation/ — source code
- tests/ — test files
- scripts/ — build/setup/test scripts

## Notes
[Any additional context for Claude]
EOF

cat > "$FEATURE_DIR/PROGRESS.md" << EOF
# Progress — $FEATURE_NAME

## Sessions
### Session 1 — $(date +"%Y-%m-%d")
- [ ] Initial implementation
- [ ] Code review
- [ ] Testing
EOF

echo "Feature scaffolded at $FEATURE_DIR/"
echo "  CONTEXT.md  — paste into Claude for context"
echo "  PROGRESS.md — track session progress"
