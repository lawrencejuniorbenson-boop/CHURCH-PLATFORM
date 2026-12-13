# Church Platform

Next.js (App Router, TypeScript, Tailwind) + Supabase (Postgres, Auth).

## Setup

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase URL and publishable key
npm run dev
```

The home page shows whether the app can reach Supabase.

## Supabase

- `src/lib/supabase/client.ts`: client for Client Components
- `src/lib/supabase/server.ts`: client for Server Components, Server Actions, Route Handlers
- `src/proxy.ts`: refreshes the auth session on each request
- `supabase/`: CLI config and (later) migrations

Link this repo to your hosted project once:

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
```

Rules: enable Row Level Security on every table in `public`; never expose the secret key in a `NEXT_PUBLIC_` variable; never commit `.env.local`.
