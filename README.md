# Church Platform

Next.js (App Router, TypeScript, Tailwind) + Supabase (Postgres, Auth).

## Features

- **Dashboard**: people by status, recent attendance, and (for finance roles)
  this month's and this year's income, expenses and net, with a 6-month chart.
- **Members directory**: search, filter by status, add, edit; each member's
  giving history by year (finance roles only).
- **Income**: tithes, offerings, donations… with category, payment method,
  optional giver, reference. Date and category filters, totals, CSV export.
- **Expenses**: same, with payee.
- **Reports**: income vs expenses for any date range, by category and by
  month, printable / save as PDF.
- **Attendance**: headcounts per service (men, women, children, first-timers).
- **Settings**: church name, currency, finance categories.
- **Staff access** (admins): give an account a role, change or remove it.

Access is enforced by Row Level Security in the database, not just the UI.
See `supabase/migrations/` for the rules and `supabase/tests/` for the tests.

| | Not signed in | Signed in, not staff | Staff | Treasurer | Admin |
|---|---|---|---|---|---|
| Members & attendance: view, add, edit | ✗ | ✗ | ✓ | ✓ | ✓ |
| Income, expenses, reports, giving history | ✗ | ✗ | ✗ | ✓ | ✓ |
| Finance categories | ✗ | ✗ | ✗ | ✓ | ✓ |
| Delete any record | ✗ | ✗ | ✗ | ✗ | ✓ |
| Church settings, staff access | ✗ | ✗ | ✗ | ✗ | ✓ |

There must always be at least one admin; the database refuses to remove or
demote the last one.

## Setup

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase URL and key
npm run dev
```

## Setting up the hosted Supabase project (once)

1. **Apply the database migrations, in order.** Either paste each file in
   `supabase/migrations/` (oldest first) into the Supabase SQL editor and run
   it once, or from your own computer:
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
2. **Turn off public sign-ups**: Authentication → Sign In / Providers →
   uncheck "Allow new users to sign up". Staff accounts are created by you.
3. **Create the first admin**: Authentication → Users → Add user (with a
   password, "Auto confirm" on). Then in the SQL editor:
   ```sql
   insert into public.staff (user_id, role, display_name)
   select id, 'admin', 'Your Name' from auth.users where email = 'you@example.com';
   ```
4. **Add more staff** in the app: create their account in Supabase
   (Authentication → Users → Add user), then use the Staff page.
5. **Set your church name and currency** on the Settings page.

## Local development with Docker

```bash
npm run db:start      # local Supabase (applies migrations)
npx supabase test db  # run the database access tests
npm run db:types      # regenerate src/lib/supabase/database.types.ts
npm run db:stop
```

Point `.env.local` at the local URL and publishable key that `db:start` prints.

## Code map

- `src/lib/supabase/`: Supabase clients (browser, server, proxy) and generated types
- `src/lib/auth.ts`: `requireStaff()`, the server-side access check
- `src/lib/members/`: member form validation and queries
- `src/app/(staff)/members/`: members pages and server actions
- `src/proxy.ts`: refreshes sessions, redirects signed-out users to `/login`

Rules: enable Row Level Security on every table in `public`; never expose the
secret key in a `NEXT_PUBLIC_` variable; never commit `.env.local`.
