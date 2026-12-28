# Sweety

Blood glucose tracker for the Kenpath assignment. The starter screen checks connectivity.

## Local setup

Use Node 24 and Docker Compose v2. On first setup, copy .env.example to .env and replace the placeholder with a random password before starting PostgreSQL. Keep it unchanged while reusing the database volume.

```sh
npm ci
docker compose up -d --wait
npm run db
npm test
npm run build
```

Run `npm run server` and `npm run client` in separate terminals. Visit http://localhost:5173 and check for “API and database connected”. Vite proxies /api to Express on port 3000. PostgreSQL listens locally on 5434. Development uses sweety and tests use sweety_test.

## Milestones

- [x] React, Express, PostgreSQL and isolated test database health check
- [ ] Add migrations for users and readings to both databases
- [ ] Register and log in with bcrypt, protect routes and test ownership with two users
- [ ] Create, list, edit and delete readings with UI and API validation for required integers 40–600, dates through today and one entry per fixed slot per day
- [ ] Daily list, month-to-date and previous calendar month with min, max, average to one decimal, count and empty states
- [ ] Test validation, duplicate entries, edits, deletions and month boundaries
- [ ] Add fictional seed data, notes, screenshots or recording, verify fresh setup and review public repository before submission
