# feature-api-integration

## Purpose
Connect the kiosk app to Eventbrite (read participant list) and Google Sheets (write check-in records).

## Requirements
- [ ] Fetch participant list from Eventbrite API on app load
- [ ] Cache participants in localStorage for offline use
- [ ] Write check-in records to Google Sheet API on each check-in
- [ ] Retry failed writes with exponential backoff
- [ ] Connection status indicator (online/offline)
- [ ] Graceful degradation when offline

## API Details (PENDING from user)
- Google Sheet API endpoint: TBD
- Google Sheet fields: TBD
- Eventbrite API endpoint: TBD
- Eventbrite API token: TBD

## Output Files
- api.js → features/feature-api-integration/implementation/api.js
