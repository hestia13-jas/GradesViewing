# Secure Grade Viewing System

A Next.js (React) implementation of the Secure Grade Viewing System spec — teachers upload
grades via Excel, student accounts are auto-created with emailed temporary passwords, and
students log in to view only published grades.

Built to deploy as a single project on **Vercel**: Next.js frontend + API routes, **PostgreSQL**
(Vercel Postgres, Neon, or Supabase — Prisma works with any of them) instead of the MySQL in the
original spec, since Vercel's serverless functions pair much better with Postgres than with a
self-hosted MySQL server.

## ⚠️ Before you do anything else

You shared a real Gmail address and app password in plain text. Treat that app password as
compromised:
1. Go to your Google Account → Security → App Passwords, delete the old one, generate a new one.
2. Put the new value in `.env` (already gitignored — never commit it).
3. Never paste real credentials into chat, issue trackers, or commit messages going forward.

## Stack

| Layer | Choice |
|---|---|
| Frontend | Next.js 14 (App Router), React, Tailwind CSS |
| Backend | Next.js API routes (same project, deploys together on Vercel) |
| Database | PostgreSQL via Prisma ORM |
| Auth | JWT (httpOnly cookie) + bcrypt password hashing |
| Email | Nodemailer — Gmail SMTP (real) or Ethereal (free fake inbox for testing) |
| Excel parsing | SheetJS (`xlsx`) |

## Project structure

```
app/
  api/            → all backend routes (auth, teacher, student, admin)
  login/, change-password/
  student/dashboard/, teacher/dashboard/, admin/dashboard/
components/       → dashboard UI (client components)
lib/              → db client, auth/session, email, password, excel parsing
prisma/schema.prisma → data model
middleware.ts     → role-based route protection
```

## 1. Local setup

```bash
npm install
cp .env.example .env   # then fill in real values in .env
```

Fill in `.env`:
- `DATABASE_URL` / `DIRECT_URL` — from your Postgres provider (see below)
- `JWT_SECRET` — run `openssl rand -base64 32` and paste the output
- `EMAIL_MODE=ethereal` for local testing (no real email needed — a preview link is printed to
  the console for every email sent), or `EMAIL_MODE=gmail` with `GMAIL_USER` +
  `GMAIL_APP_PASSWORD` to send real mail

Push the schema and seed the first admin account:

```bash
npm run db:push
npm run db:seed
```

The seed script prints the admin's temporary password — log in with it, you'll immediately be
asked to set a permanent one.

Run the app:

```bash
npm run dev
```

## 2. Getting a Postgres database that works with Vercel

Any of these work with zero code changes:

- **Vercel Postgres** (Storage tab in your Vercel project → Create Database → Postgres). Vercel
  auto-populates the env vars for you.
- **Neon** (neon.tech, generous free tier) — copy the pooled connection string into
  `DATABASE_URL` and the direct one into `DIRECT_URL`.
- **Supabase** — same idea, both a pooled and direct connection string are available in
  Project Settings → Database.

## 3. Deploying to Vercel

1. Push this project to a GitHub repo (`.env` will not be included — that's intentional).
2. In Vercel: New Project → import the repo.
3. Add the environment variables from your `.env` (Project Settings → Environment Variables).
4. Deploy. Vercel runs `prisma generate` automatically via the `postinstall` script.
5. After the first deploy, run the seed script once against the production database
   (e.g. `npx prisma db seed` locally with `DATABASE_URL` pointed at production, or via
   `vercel env pull` first).

## How each spec feature maps to this code

| Spec feature | Where |
|---|---|
| Teacher uploads Excel, system validates & saves | `app/api/teacher/upload/route.ts`, `lib/excel.ts` |
| Auto account generation | same route — `generateTempPassword`, `buildStudentEmail` in `lib/password.ts` |
| Email notification on account creation | `lib/email.ts` → `sendAccountCreatedEmail` |
| First-login forced password change | `middleware.ts` (redirects while `mustChangePassword`), `app/change-password` |
| Student views only published grades | `app/api/student/grades/route.ts` filters `isPublished: true` |
| Publish / unpublish grades + notify | `app/api/teacher/grades/route.ts` (`POST`), emails via `sendGradePublishedEmail` |
| Resend login credentials | `app/api/teacher/students/resend/route.ts` |
| Admin: manage users, reset access | `app/api/admin/users/route.ts` |
| Grade statistics report | `app/api/admin/reports/route.ts` (`type=summary`) |
| Grade access logs | `AccessLog` model, written on login/view/upload/publish; read via `type=access-logs` |
| Forgot password | `app/api/auth/forgot-password/route.ts` |

## Email address convention

New students without an email column filled in get one generated as
`surname.firstname@cvsu.edu.ph` (see `buildStudentEmail` in `lib/password.ts`) — matching the
convention you specified. If your Excel file already has an `Email` column, that value is used
instead.

## Notes / things to decide as you go

- Grades are free-text (`"1.50"`, `"PASSED"`, etc.) to match the two formats shown in the spec.
  If you want strict numeric grading only, tighten the `grade` field validation in `lib/excel.ts`.
- Teachers currently share one flat list of grades/students — if you need per-teacher subject
  ownership (a teacher only sees their own sections), that's a small addition to the `Subject`
  model (add a `teacherId`) and the relevant queries.
- Rate limiting isn't implemented on login/forgot-password — add it (e.g. Vercel's built-in
  rate limiting or Upstash) before going to production to reduce brute-force risk.
