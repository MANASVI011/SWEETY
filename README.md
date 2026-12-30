# Sweety

A personal glucose journal built with React, TypeScript, Vite, Node.js, Express and PostgreSQL. Record a fasting reading and one reading after each meal. Review a single day, the month so far or the entire previous month.

[Open the live demo](https://sweety-zeta.vercel.app) · [Reviewer login](#reviewer-logins) · [Phase results and manual checklist](PROGRESS.md) · [Screenshots](screenshots/) · [Download the captioned demo (2 min 14 s)](demo/Sweety-demo.mp4)

![Daily report](screenshots/02-daily.png)

[Hosted demo setup](DEPLOY.md) · [Environment template](.env.example) · [Database schema](db/schema.sql) · [Demo seed](db/seed.mjs)

## Install

For a fresh checkout, install Git, Node.js 24 with npm and Docker Desktop or Docker Engine with Compose v2. Docker is only needed for the isolated database and the full Compose setup.

```sh
git clone https://github.com/MANASVI011/SWEETY.git
cd SWEETY
npm ci
```

For an instant review, [open the deployment](https://sweety-zeta.vercel.app) and select **Try the demo**. For local work choose one of the following options.

## Run the local UI with live data

With Node 24 in the repository folder, run `npm ci` and `npm run shared`. Open [localhost:5174](http://localhost:5174) and use the [reviewer login](#reviewer-logins). This starts React locally and sends API requests to the deployed Sweety server. It uses the same Neon records and sign-in credentials as the public demo. It needs internet access. No local database, Docker, Vercel account or secret is required.

**Changes are live.** Use fictional data only. Localhost and the website have independent sign-in sessions. Accounts that exist only in your old Docker volume stay there. To use this mode with `npm run client`, set `SWEETY_USE_LIVE_API=true` in the root `.env` and restart Vite. Leave this off for working on the local backend. Never put database URLs in client code.

## Run locally with an isolated database

### 1. Configure the environment

Start Docker. In the project root, copy the [environment template](.env.example) once. Keep any existing local file and its original password.

```sh
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env`. Replace the POSTGRES_PASSWORD placeholder with a unique local password. Keep SWEETY_USE_LIVE_API false and leave both managed database URLs unset. Never commit credentials.

### 2. Set up PostgreSQL and seed the reviewer

```sh
docker compose up -d --wait db
npm run db
npm run seed
```

The database service starts PostgreSQL 16. [Setup](db/setup.mjs) applies the schema to the development database and the separate test database. [The seed script](db/seed.mjs) uses [fictional fixtures](db/fixtures.mjs) and leaves an existing reviewer account untouched.

### 3. Start the API and client

From the project root run `npm run server` in terminal one. Check [API health](http://127.0.0.1:3000/api/health). In terminal two run `npm run client`. Open the address printed by Vite, usually [localhost:5173](http://localhost:5173). Vite forwards API calls to port 3000.

### 4. Test and build

Run these in a third terminal with the database running. See [Verification](#verification) for the optional browser walkthrough.

```sh
npm test
npm run build
```

Stop the servers with Ctrl+C. Use `docker compose stop` to retain the volume. If port 5434 is unavailable, change DB_PORT in .env before starting the database. When restarting, keep the same password and volume.

## Docker quick start

To run the built app and PostgreSQL together, complete the environment setup above, stop any local server on port 3000, then run `docker compose up --build -d --wait`. Open [localhost:3000](http://localhost:3000). The app container initializes PostgreSQL and seeds the reviewer on startup. Use `docker compose stop` before switching to the separate servers.

## Reviewer logins

Select **Try the demo** to open the seeded journal or enter the details below. A fresh installation creates one fictional reviewer. These credentials are public and intentionally simple. Do not use this password for a real account or for PostgreSQL. Anyone with the shared login can change its journal.

| Name | Email | Password | Select this date |
| --- | --- | --- | --- |
| Sweety Demo | `user@example.test` | `12345678` | 30 December 2026 |

[December screenshot](screenshots/14-december.png) · Four readings per day from 15–30 December plus four November readings give 68 readings. All readings shows nine pages of up to eight entries. The 64 December readings fill eight pages under the month-to-date chart. Only dates up to today in India are seeded.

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
| PORT | Optional server port override. Local Vite expects 3000. |
| PRIVATE_DATABASE_URL | Optional direct URL in .env.private for a separate private transfer only. See DEPLOY.md. |
| SWEETY_URL | Optional browser script URL. Export it in the shell if TEST_PORT changes |

## How it works

- db/setup.mjs creates sweety_test and applies db/schema.sql to sweety and sweety_test. PostgreSQL constrains glucose and permits slots 0–3 in display order. Uniqueness across owner, date and slot prevents duplicates under concurrent requests and limits each day to four readings.
- server/app.ts handles POST /api/auth/register, /login and /logout under /api/auth, plus GET /api/auth/me. Registration signs in immediately. Emails are trimmed and lowercased. Passwords require eight characters and at most 72 UTF-8 bytes for bcrypt. Registration uses bcrypt with a random salt and cost 12. Login uses bcrypt.compare against the stored hash. There is no character-class requirement. A random HttpOnly SameSite=Strict cookie identifies a revocable seven-day session by its digest. Mutations require JSON, including an empty JSON object for logout and deletion.
- server/readings.ts takes ownership from the session. GET /api/readings?date=2026-10-15 lists a day. POST /api/readings and PATCH /api/readings/:id accept the full object `{"date":"2026-10-15","slot":0,"value":80}`. DELETE /api/readings/:id removes one owned record. Missing and inaccessible IDs both return 404.
- `GET /api/readings?page=1&limit=20` returns page, limit, total and items in descending date order and then slot order. Page starts at 1. Limit defaults to 20 and accepts 1–100. The History tab requests eight at a time. View day opens the associated daily report. A date query alone preserves the original array response.
- GET /api/reports?type=monthly&date=2026-10-15 accepts daily, mtd or monthly. Inclusive date bounds select at most 124 rows, so the server can calculate all statistics from the same result. Empty ranges return null statistics. The UI formats averages to one decimal. Each monthly report displays eight rows at a time from the complete result. Moving between pages changes only the list. Counts, statistics and the chart continue to cover the entire period.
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

**Assumptions.** Dates use the Asia/Kolkata calendar. Monthly means the complete previous calendar month. The chart’s horizontal axis shows the day of the month and its vertical axis shows glucose in mg/dl. Teal markers represent recorded daily means. Missing days never count as zero. The summary averages all individual readings, including days with fewer than four values.

**Limitations and improvements.** The public Vercel and Neon demo uses fictional data and a shared reviewer account. Before accepting personal health data, I would add rate limiting, password recovery, expired-session cleanup, a separate least-privilege database role and a formal privacy review. I would also expand keyboard and screen-reader testing.

## Development

Manasvi N built Sweety with Codex assistance for implementation, testing and documentation. The initial 24 commits were reattributed to the project owner with their original contents, messages and dates preserved.
