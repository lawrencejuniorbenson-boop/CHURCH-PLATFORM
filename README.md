# Church Platform

Next.js (App Router, TypeScript, Tailwind) + Supabase (Postgres, Auth).

## Features

- **Staff sign-in** (email + password). Signing in is not enough: an account
  must also be on the `staff` list. Signed-in users who aren't see an
  "access not approved" page and can read nothing.
- **Members directory**: list, search (name, email, phone), filter by status,
  add, edit. Only admins can delete.

Access is enforced by Row Level Security in the database, not just the UI.
See `supabase/migrations/` for the rules and `supabase/tests/` for the tests.

| | Not signed in | Signed in, not staff | Staff | Admin |
|---|---|---|---|---|
| View / add / edit members | ✗ | ✗ | ✓ | ✓ |
| Delete members | ✗ | ✗ | ✗ | ✓ |
| Manage the staff list | ✗ | ✗ | ✗ | ✓ |

## Setup

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase URL and key
npm run dev
```

## Setting up the hosted Supabase project (once)

1. **Apply the database migration.** Either paste
   `supabase/migrations/*_staff_and_members.sql` into the Supabase SQL editor
   and run it, or from your own computer:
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
4. **Add more staff** the same way, with role `'staff'`.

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
