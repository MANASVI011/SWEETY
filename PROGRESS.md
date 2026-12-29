# Sweety delivery checklist

Each phase is checked after its tests pass. Results below describe the version at each checkpoint.

- [x] Phase 1 — Reading validation, duplicate messages, expired sessions, network recovery, authentication review and 2026 demo dates
- [x] Phase 2 — Responsive journal, keyboard controls, password visibility, save feedback, deletion confirmation and chart labels
- [x] Phase 3 — Paginated history, full Compose startup and React Testing Library
  - [x] Phase 3a — History across dates and page boundaries
  - [x] Phase 3b — App and database in Compose
  - [x] Phase 3c — React form tests
- [x] Phase 4 — End-to-end regression, calendar boundaries, isolation, restart and clean installation
- [x] Phase 5 — README, environment examples, API guide and repository review
- [ ] Phase 6 — Screenshots, demo evidence and submission preparation
- [ ] Manual review by Manasvi
- [ ] Reply in the original Kenpath email thread by 31 December 2026

## Test record

### Phase 1 · Passed

Build, six Node checks and Chromium passed on an isolated PostgreSQL instance. Verified bcrypt storage, rejected cross-site writes, isolation, invalid and duplicate inputs, full days, failed save with retry, persistence, logout and session expiry. The 2026 fixture has a new email to preserve older demo accounts.

### Phase 2 · Passed

Build, six Node checks and Chromium passed. Checked password visibility, save and delete messages, Escape cancellation, Enter registration, the chart and a 375 px layout. Inspected login, mobile and confirmation screenshots.

### Phase 3a · Passed

Seven Node checks, build and Chromium passed. Tested a second user, invalid page sizes, out-of-range pages, stable ordering, and Next and Previous in History.

### Phase 3b · Passed

Both services reached healthy status. Verified non-root app, seed login, cookie and readings after restarting both containers, plus the complete browser flow. This Cloud builder rejected the registry certificate, so the test used a temporary build with npm ci --offline and a read-only cache. Standard online Docker dependency download remains unverified here.

### Phase 3c · Passed

Build and all 15 Node checks passed, including eight React Testing Library tests covering blank, out-of-range and fractional values, future dates, both valid boundaries, slot selection and edits surviving failed saves.

### Phase 4 · Passed

A fresh directory from the Git index passed npm ci --offline, schema setup, repeat seeding, TypeScript and Vite build, 17 checks and a complete desktop and mobile Chromium run. Two concurrent inserts produced one success and one conflict. Checked all three October 2026 report ranges and totals, empty ranges, rounding, January and leap February. Restart persistence was verified in 3b.

### Phase 5 · Passed

Confirmed the public default branch, README links, documented environment variables and Compose configuration. Checked main history paths for .env, private key files and node_modules. Fixed the Vite proxy matching api.ts and verified the complete browser suite through localhost:5173 with the documented development commands.
