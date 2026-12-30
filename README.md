# Sweety

A personal glucose journal built with React, TypeScript, Vite, Express and PostgreSQL 16.

[Open the live demo](https://sweety-zeta.vercel.app) · [Reviewer login](#reviewer-logins) · [Phase results and manual checklist](PROGRESS.md) · [Screenshots](screenshots/) · [Download the captioned demo (2 min 14 s)](demo/Sweety-demo.mp4)

![Daily report](screenshots/02-daily.png)

[Hosted demo setup with Vercel and Neon](DEPLOY.md)

## Run the local UI with live data

With Node 24 in the repository folder, run `npm ci` and `npm run shared`. Open [localhost:5174](http://localhost:5174) and use the [reviewer login](#reviewer-logins). This starts React locally and sends API requests to the deployed Sweety server. It uses the same Neon records and sign-in credentials as the public demo. It needs internet access. No local database, Docker, Vercel account or secret is required.

**Changes are live.** Use fictional data only. Localhost and the website have independent sign-in sessions. Accounts that exist only in your old Docker volume stay there. To use this mode with `npm run client`, set `SWEETY_USE_LIVE_API=true` in the root `.env` and restart Vite. Leave this off for working on the local backend. Never put database URLs in client code.

## Docker quick start

Clone the project with `git clone https://github.com/MANASVI011/SWEETY.git` and run `cd SWEETY`. With Docker Compose v2 running, create .env as described in step 3 below, then run `docker compose up --build -d --wait`. Visit http://localhost:3000. The app initializes PostgreSQL, seeds the demo account and serves the built frontend and API. Run `docker compose stop` before switching to local development.

## Run locally with an isolated database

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
6. Sign in with the fictional account below. The local seed leaves any existing account untouched. Use a new account for your own tests.
7. Stop each terminal with Ctrl+C. Run `docker compose stop` to retain data. Next time run `docker compose up -d --wait db` and start the two servers again.

If port 5434 is busy, change DB_PORT in .env and rerun Compose before starting the API. If Docker reports an authentication failure, check the password used when creating the volume. Running npm run db again safely creates missing tables. No manual SQL import is needed.

## Reviewer logins

Select **Try the demo** to open the seeded journal or enter the details below. A fresh installation creates one fictional reviewer. These credentials are public and intentionally simple. Do not use this password for a real account or for PostgreSQL. Anyone with the shared login can change its journal.

| Name | Email | Password | Select this date |
| --- | --- | --- | --- |
| Sweety Demo | `user@example.test` | `12345678` | 30 December 2026 |

[December screenshot](screenshots/14-december.png) · Four readings per day from 15–30 December plus four November readings give 68 readings. History displays 14 pages of five or fewer entries. Only dates up to today in India are seeded.

### Existing local demo accounts

Run `npm run seed` or restart the rebuilt Compose app to create the reviewer if missing. This will not edit existing users. For an existing **fictional** account only, run `npm run seed:december` from the project folder or `docker compose exec app npm run seed:december` with the rebuilt Compose app running. Enter that account’s exact email and confirm when prompted. This adds synthetic data for missing slots on 15–30 December 2026, skipping future dates. Existing values and passwords are preserved. This operation does not create accounts, add November data or upload readings to GitHub. Do not mix sample readings with real health data.

## Demo in two minutes

1. Select 30 December 2026. Use the calendar or the day arrows to navigate. Morning (fasting), After breakfast, After lunch and After dinner show 88, 116, 128 and 124 mg/dl. Verify average 114.0, low 88, high 128 and count 4.
2. Try Add reading with 95. The full day error preserves the form. Close it.
3. Month to date covers 1–30 December with 64 readings and 16 chart points. Previous month covers 1–30 November with four readings. Hover over, tap or focus a point to inspect its date and average. Open History and try Next and Previous.
4. Return to Daily and choose 14 December 2026. Add 92 for Morning. Try adding Morning again to see the duplicate warning. Close the dialog.
5. Edit 92 to 115, then delete the entry and confirm the empty state. Sign out. Use a second account to verify isolation.

[Browse all screenshots](screenshots/)

## Configuration

| Variable | Default or purpose |
| --- | --- |
| POSTGRES_PASSWORD | Required in .env before creating the database volume |
| DB_HOST and DB_PORT | 127.0.0.1 and 5434 locally. Compose connects internally to db on 5432 |
| APP_PORT | Host port for the Compose web app, default 3000 |
| NODE_ENV | development locally. test selects sweety_test for the server and seed. production requires HTTPS |
| LISTEN_HOST and SERVE_CLIENT | Local API defaults to 127.0.0.1 and false. Compose overrides both to serve the frontend within the container |
| TEST_PORT | Browser test server port, default 3031 |
| SWEETY_USE_LIVE_API | Optional. Set true to use the hosted API on localhost:5174. Defaults to false |
| DATABASE_URL, DATABASE_URL_UNPOOLED | Production database URLs supplied by the Neon integration. Never needed for shared mode |
| SWEETY_URL | Optional browser script URL. Export it in the shell if TEST_PORT changes |

## How it works

- db/setup.mjs creates sweety_test and applies db/schema.sql to sweety and sweety_test. PostgreSQL constrains glucose and permits slots 0–3 in display order. Uniqueness across owner, date and slot prevents duplicates under concurrent requests and limits each day to four readings.
- server/app.ts handles POST /api/auth/register, /login and /logout under /api/auth, plus GET /api/auth/me. Registration signs in immediately. Emails are trimmed and lowercased. Passwords require eight characters and at most 72 UTF-8 bytes for bcrypt. Registration uses bcrypt with a random salt and cost 12. Login uses bcrypt.compare against the stored hash. There is no character-class requirement. A random HttpOnly SameSite=Strict cookie identifies a revocable seven-day session by its digest. Mutations require JSON, including an empty JSON object for logout and deletion.
- server/readings.ts takes ownership from the session. GET /api/readings?date=2026-10-15 lists a day. POST /api/readings and PATCH /api/readings/:id accept the full object `{"date":"2026-10-15","slot":0,"value":80}`. DELETE /api/readings/:id removes one owned record. Missing and inaccessible IDs both return 404.
- `GET /api/readings?page=1&limit=20` returns page, limit, total and items in descending date order and then slot order. Page starts at 1. Limit defaults to 20 and accepts 1–100. The History tab requests five at a time and View day opens the associated daily report. A date query alone preserves the original array response.
- GET /api/reports?type=monthly&date=2026-10-15 accepts daily, mtd or monthly. Inclusive date bounds select at most 124 rows, so the server can calculate all statistics from the same result. Empty ranges return null statistics. The UI formats averages to one decimal.
- client/main.tsx handles sign-in, dashboard, tabs and the reading dialog. Saving opens the affected day. Database conflicts return 409 and leave the form open.

## Verification

Run `npm test` after database setup. This includes React Testing Library with jsdom for the reading form. Node's test runner and Supertest exercise the real API against sweety_test. npm run build type-checks and bundles the frontend.

Optional browser regression on Linux with Python 3, Playwright and Chromium at /usr/bin/chromium, from the project root after building:

```sh
python -m venv /tmp/sweety-check
/tmp/sweety-check/bin/python -m pip install playwright
NODE_ENV=test npm run seed
npm run browser
```

In another terminal run `/tmp/sweety-check/bin/python tests/browser.py`. This uses the built client on port 3031 and sweety_test, creates a fictional test account and refreshes screenshots. Run against an unchanged seeded fixture. Stop the browser test server with Ctrl+C.

## Manual acceptance checks

Use 30 December 2026. Daily should show 114.0 mg/dl for four readings. Month to date should show 115.3 for 64. Previous month should cover 1–30 November and show 112.0 for four. History should open each recorded day. Try 39, 40, 600, 601, a decimal, a blank value and a future date on an empty day. Sign out and check that a second account has its own journal.

## Notes

Dates use Asia/Kolkata for today and SQL DATE for calendar days. The monthly report means the complete previous calendar month. The public demo runs on Vercel and Neon PostgreSQL in Singapore. Use fictional data only. Local installations have their own PostgreSQL database. Compose can serve the built app and PostgreSQL together. NODE_ENV=production enables Secure cookies and requires HTTPS. Before using real data I would add rate limits, session cleanup, a least-privilege application database role, password recovery and a privacy review. Monthly views plot daily averages by calendar day. Only recorded dates receive markers. The period average weights each reading equally. With more time I would add keyboard-focused component tests.

## Development

Manasvi N built Sweety with Codex assistance for implementation, testing and documentation. The initial 24 commits were reattributed to the project owner with their original contents, messages and dates preserved.
