# Sweety delivery checklist

## Submission checks

- [x] Register with name, email and password. Log in, log out and verify that bcrypt hashes and user-specific queries protect each journal.
- [x] Add, view, edit and delete readings for the four fasting and post-meal slots.
- [x] Show errors for a missing value, a value outside the whole-number range 40–600, a duplicate slot, a fifth entry or a future date.
- [x] Show each day's slots and calculate count, low, high and one-decimal average for Daily, Month to date and Previous month. Handle empty ranges.
- [x] Check the labeled chart and its interactive points on the deployed app. Verify all eight December pages and nine History pages with 68 fictional readings. Changing pages keeps the report totals and chart intact.
- [x] Check desktop and [mobile layout](screenshots/15-mobile-month.png), run the production build, API tests, React form tests and browser walkthrough.
- [x] Include [installation, database, client, server, tests and Notes](README.md), [environment template](.env.example), [seed](db/seed.mjs), [screenshots](screenshots/) and [captioned walkthrough](demo/Sweety-demo.mp4).

## Implementation phases

Results below describe the version at each checkpoint. Older tests used five rows per page and reported 14 pages. The current lists show up to eight rows per page.

- [x] Phase 1 — Reading validation, duplicate messages, expired sessions, network recovery, authentication review and 2026 demo dates
- [x] Phase 2 — Responsive journal, keyboard controls, password visibility, save feedback, deletion confirmation and chart labels
- [x] Phase 3 — Paginated history, full Compose startup and React Testing Library
  - [x] Phase 3a — History across dates and page boundaries
  - [x] Phase 3b — App and database in Compose
  - [x] Phase 3c — React form tests
- [x] Phase 4 — End-to-end regression, calendar boundaries, isolation, restart and clean installation
- [x] Phase 5 — README, environment examples, API guide and repository review
- [x] Phase 6 — Screenshots, demo evidence and submission preparation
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

## Manual review

Use [the setup guide](README.md) with fictional information. Leave these boxes open until someone has run through the app manually.

- [ ] Sign in as the seeded demo user. Select 30 December 2026. Check 88, 116, 128 and 124 mg/dl in slot order and a 114.0 average.
- [ ] Confirm the fifth entry is rejected. Check that month to date shows 64 readings averaging 115.3 and previous month covers 1–30 November with four averaging 112.0.
- [ ] Browse History in both directions. Open a date, then return to 14 December 2026.
- [ ] Test blank, decimal, 39, 601 and future dates. Confirm that correcting the field clears its warning. Save 40 and edit to 600. Try a duplicate and confirm there is still only one reading.
- [ ] Refresh the page, reselect the date and cancel deletion once before confirming. Check the empty report.
- [ ] Sign out and create a second fictional account. Check the original account’s dates are empty for this user.
- [ ] Review the public README and screenshots. Send the link and evidence only after review.

## Optional scope

Included bonuses are pagination, monthly line charts of daily averages, full Compose startup and React Testing Library. Redis caching, BullMQ reminder logs and doctor access are outside this version. The report query reads at most 124 rows per month. Adding a doctor role would require an explicit assignment and access policy.

### Phase 6 · Passed

Checked 13 screenshots and sampled the captioned 134-second MP4 recorded with fictional data. Corrected a stale input warning and reran the build and 17 checks. The first browser rerun overlapped the recording and detected its temporary entry. Verified six readings averaging 105.8 after cleanup, then reran the browser suite in isolation successfully. A draft reply is available separately. Manual sign-off and email delivery remain open.

## December demo · Passed

- [x] Added a separate fictional Manasvi Demo login. Confirmed 64 readings from 15–30 December and four in November on PostgreSQL 16.16.
- [x] Verified that the opt-in local demo command preserves an existing value, inserts the remaining 63 slots and adds zero on a repeat. Tested cancellation and an unknown email.
- [x] Build, 18 automated checks, full Chromium regression and the December login/report/logout walkthrough passed. Checked the daily, month-to-date and previous-month averages of 114.0, 115.3 and 112.0 mg/dl.
- [ ] Optional local check on a Mac using fictional data only. A separate local database requires its own seed run.

## Phase 7 · Hosted demo

- [x] Vercel API entry point, static build, managed PostgreSQL settings and dedicated schema setup.
- [x] Local deployment rehearsal on PostgreSQL with a restricted login, including repeated setup, nonempty database refusal, registration, session cookies, report reads, writes and logout. Build, 21 automated checks and Chromium passed.
- [x] Connected a dedicated Neon database to Vercel production and verified the live app.
- [x] Confirmed external access in a fresh browser session without Vercel credentials.

### Optional private migration

- [x] Tested the one-time copy using two local PostgreSQL databases with test data. Verified cancellation, exact preservation of two users and 14 readings, working ID sequences, zero transferred sessions and refusal to overwrite existing tables.
- [ ] Transfer from the original Mac only if a separate private snapshot is needed. No personal data is required for the public demo.

## Single reviewer update · Passed locally

- [x] A fresh installation now seeds only Sweety Demo. The previous two fixtures are retired. Repeated setup preserved one account and 68 readings on an isolated PostgreSQL database.
- [x] Build and all 21 automated checks passed. The browser test signed in with the new reviewer password, checked all three reports, 16 December chart points and all 14 History pages including three rows on the last page. It also checked a separate account on mobile.
- [x] Updated 14 screenshots and sampled the new 134-second captioned walkthrough using the same December reviewer login.

## Phase 7 · Live verification passed on 30 December 2026

- [x] [Production](https://sweety-zeta.vercel.app) built from GitHub main. Vercel runs the API in Singapore. Production alone is connected to the dedicated Neon database. The initial build created one fictional reviewer.
- [x] The public health check returned ready. An unauthenticated readings request returned 401. A fresh Chromium session signed in, verified all three reports on 30 December, the 16 December chart points, and all 14 History pages, then signed out.
- [x] Confirmed the session cookie was Secure and HttpOnly. Added a temporary reading on 14 December, verified a duplicate returned 409, edited the reading and read it back, then deleted it. Compared all 68 records before and after, and verified a 401 after logout.

## Shared localhost mode

- [x] Verified the deployed reviewer through localhost:5174, including three reports and all 14 history pages. A temporary account registered on the website signed in locally. An edit from localhost appeared on the website after reload. Another account could neither edit nor delete the temporary account's reading. Removed the test account. Confirmed 68 reviewer entries and bcrypt storage in Neon.
- [x] Checked the build, 21 automated tests and isolated Chromium regression. The default Docker workflow and test database remain independent of the hosted demo.

## Interface refresh · Local checks passed

- [x] New responsive sign-in, demo shortcut, day controls, daily chart, interactive monthly points, history and reading forms. Shared localhost displays a warning about editing the live demo.
- [x] Production build, 21 automated tests and Chromium walkthrough passed. Checked daily chart values and date navigation. Used the demo shortcut in a separate desktop and mobile layout check across widths of 320, 375, 768, 915, 1366 and 1440 pixels.

## Live interface and shared data · Passed

- [x] Verified the public sign-in, date arrows, three reports, all 14 pages, mobile layout, registration, blank and out-of-range errors, duplicate slots, the daily limit and future dates. Verified editing, deletion, empty days, retry after a network interruption, and session expiry.
- [x] Verified login for a temporary fictional user across the live UI and the shared local UI. Changed a reading locally, reloaded on the website and verified the updated value. A different account received 404 on attempts to edit and delete it. Removed the QA account and confirmed 68 reviewer readings.
- [x] Checked the demo shortcut and a monthly chart point by keyboard on both the public URL and localhost. Replaced all 14 screenshots and sampled the refreshed 134-second captioned recording.
