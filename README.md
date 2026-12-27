# SeamFix Voting API

**Live demo:** https://seam-fix-project-1-voting-frontend.vercel.app (sign in as voter or admin with one click; sample data resets daily)

**API:** https://voting-brmu.onrender.com

State-by-state polls: admins create them, voters vote once in polls for their own state, and results open when a poll closes.

NestJS, TypeORM and PostgreSQL. The web app is in [SeamFix-Project-1-Voting-frontend-](https://github.com/snebo/SeamFix-Project-1-Voting-frontend-) (Angular).

## What it does

- Sign-up and sign-in with JWT access and refresh tokens
- Roles for voters, candidates and admins
- One vote per person per poll, limited to the voter's state, enforced by a database constraint
- Polls expire on a schedule; deleted polls are kept for 24 hours before removal
- Rate limits, health check and a request log with credentials blanked

## Demo mode

Set `DEMO_MODE=true` to offer a voter and an admin account on the sign-in page.

**This erases the database.** All tables are replaced with sample data at first start and again once a day. Only use it on a database that holds nothing you want to keep.

While it is on, the request log cannot be read and real sign-ups' email addresses are masked.

## Run it

```bash
npm ci
npm run start:dev
```

Settings go in `.env`:

| Name | Example |
|---|---|
| `NODE_ENV` | `development` creates the tables for you; `production` does not and uses SSL |
| `PORT` | `3000` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | your PostgreSQL |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | two long random strings |
| `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN` | `15m`, `7d` |
| `DEMO_MODE` | `true` or leave unset |

## Tests

`npx jest redact demo` covers the log redaction and email masking. The generated controller and service specs do not yet set up their dependencies and fail.
