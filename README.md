# Sweety

A personal glucose journal built with React, TypeScript, Vite, Express and PostgreSQL 16.

![Daily report](screenshots/02-daily.png)

## Docker quick start

Create .env as described below, then run `docker compose up --build -d --wait`. Visit http://localhost:3000. The app initializes PostgreSQL, seeds the demo account and serves the built frontend and API. Run `docker compose stop` before switching to local development.

## Run locally

1. Install Node.js 24 with npm, Git and Docker Desktop or Docker Engine with Compose v2. Start Docker. Open a terminal in the directory containing package.json.
2. Run `node -v`, `npm -v`, `docker info` and `docker compose version` to confirm your tools are ready.
3. Copy .env.example to .env with `cp .env.example .env` or PowerShell `Copy-Item .env.example .env`. Replace the password placeholder with a unique local alphanumeric password. Keep the same password while reusing this volume. Never commit .env.
4. Run the following in order.

```sh
npm ci
docker compose up -d --wait db
npm run db
npm run seed
npm test
npm run build
npm run server
```

5. Leave the server running. Open a second terminal in the same folder and run `npm run client`. Open the local URL Vite prints, usually http://localhost:5173. The Vite proxy sends /api to port 3000. Visit /api/health through Vite to check connectivity.
6. Sign in with **maya2026@example.test** and **DemoOnly42!** for fictional data. The local seed leaves any existing account untouched. Use a new account for your own tests.
7. Stop each terminal with Ctrl+C. Run `docker compose stop` to retain data. Next time run `docker compose up -d --wait db` and start the two servers again.

If port 5434 is busy, change DB_PORT in .env and rerun Compose before starting the API. If Docker reports an authentication failure, check the password used when creating the volume. Running npm run db again safely creates missing tables. No manual SQL import is needed.

## Demo in two minutes

1. Select 15 October 2026. Morning (fasting), After breakfast, After lunch and After dinner show 80, 100, 120 and 130 mg/dl. Verify average 107.5, low 80, high 130 and count 4.
2. Try Add reading with 95. The full day error preserves the form. Close it.
3. Month to date covers 1–15 October with six readings. Previous month covers 1–30 September with four readings.
4. Return to Daily and choose 2 October 2026. Add 92 for Morning. Try adding Morning again to see the duplicate warning. Close the dialog.
5. Edit 92 to 115, then delete the entry and confirm the empty state. Sign out. Use a second account to verify isolation.

[Browse all screenshots](screenshots/)

## How it works

- db/setup.mjs creates sweety_test and applies db/schema.sql to sweety and sweety_test. PostgreSQL constrains glucose and permits slots 0–3 in display order. Uniqueness across owner, date and slot prevents duplicates under concurrent requests and limits each day to four readings.
- server/app.ts handles POST /api/auth/register, /login and /logout under /api/auth, plus GET /api/auth/me. Registration signs in immediately. Emails are trimmed and lowercased. Passwords require eight characters and at most 72 UTF-8 bytes for bcrypt. Only hashes are stored. A random HttpOnly SameSite=Strict cookie identifies a revocable seven-day session by its digest. Mutations require JSON, including an empty JSON object for logout and deletion.
- server/readings.ts takes ownership from the session. GET /api/readings?date=2026-10-15 lists a day. POST /api/readings and PATCH /api/readings/:id accept the full object `{"date":"2026-10-15","slot":0,"value":80}`. DELETE /api/readings/:id removes one owned record. Missing and inaccessible IDs both return 404.
- GET /api/reports?type=monthly&date=2026-10-15 accepts daily, mtd or monthly. Inclusive date bounds select at most 124 rows, so the server can calculate all statistics from the same result. Empty ranges return null statistics. The UI formats averages to one decimal.
- client/main.tsx handles sign-in, dashboard, tabs and the reading dialog. Saving opens the affected day. Database conflicts return 409 and leave the form open.

## Verification

Run npm test after database setup. Node's test runner and Supertest exercise the real API against sweety_test. npm run build type-checks and bundles the frontend.

Optional browser regression on Linux with Python 3, Playwright and Chromium at /usr/bin/chromium, from the project root after building:

```sh
python -m venv /tmp/sweety-check
/tmp/sweety-check/bin/python -m pip install playwright
NODE_ENV=test npm run seed
npm run browser
```

In another terminal run `/tmp/sweety-check/bin/python tests/browser.py`. This uses the built client on port 3031 and sweety_test, creates a fictional test account and refreshes screenshots. Run against an unchanged seeded fixture. Stop the browser test server with Ctrl+C.

## Notes

Dates use Asia/Kolkata for today and SQL DATE for calendar days. The monthly report means the complete previous calendar month. The demo is intended for local use with fictional data. Compose can serve the built app and PostgreSQL together. NODE_ENV=production enables Secure cookies and requires HTTPS. Before using real data I would add rate limits, session cleanup, a least-privilege application database role, password recovery and a privacy review. Monthly views plot daily averages by calendar day. Only recorded dates receive markers. The period average weights each reading equally. With more time I would add keyboard-focused component tests.
