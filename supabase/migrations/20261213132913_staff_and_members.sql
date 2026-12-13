-- Staff sign-in and members directory.
--
-- Access model:
--   * Signing in is not enough. A user must also have a row in public.staff.
--   * Staff can view, add and edit members. Only admins can delete members
--     or manage the staff list.
--   * The anon role (not signed in) gets no access to either table.
--
-- The first admin has to be added by hand in the Supabase SQL editor
-- (see README.md), because no one can pass the admin check before then.

-- ---------------------------------------------------------------------------
-- Private schema for helper functions. It is not exposed by the Data API.
-- ---------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Staff allowlist
-- ---------------------------------------------------------------------------
create type public.staff_role as enum ('admin', 'staff');

create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.staff_role not null default 'staff',
  display_name text,
  created_at timestamptz not null default now()
);

comment on table public.staff is
  'Signed-in users allowed to use the platform. No row here means no access.';

alter table public.staff enable row level security;

-- These helpers read public.staff, which has RLS of its own. SECURITY DEFINER
-- lets the check read it without the policies recursing into themselves.
-- They live in the unexposed private schema, only answer about the calling
-- user (auth.uid()), and pin search_path.
create function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.staff where user_id = (select auth.uid())
  );
$$;

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.staff
    where user_id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke all on function private.is_staff() from public;
revoke all on function private.is_admin() from public;
grant execute on function private.is_staff() to authenticated;
grant execute on function private.is_admin() to authenticated;

-- Staff can see the staff list (for "added by" names and so on).
create policy "Staff can view staff"
  on public.staff for select
  to authenticated
  using ((select private.is_staff()));

create policy "Admins can add staff"
  on public.staff for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "Admins can update staff"
  on public.staff for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Admins can remove staff"
  on public.staff for delete
  to authenticated
  using ((select private.is_admin()));

revoke all on table public.staff from anon, authenticated;
grant select, insert, update, delete on table public.staff to authenticated;

-- ---------------------------------------------------------------------------
-- Members directory
-- ---------------------------------------------------------------------------
create type public.membership_status as enum (
  'visitor',
  'regular_attender',
  'member',
  'inactive'
);

create table public.members (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (length(btrim(first_name)) > 0),
  last_name text not null check (length(btrim(last_name)) > 0),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text,
  address text,
  date_of_birth date,
  status public.membership_status not null default 'visitor',
  joined_on date,
  notes text,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.members is
  'People in the church community. Visible to staff only.';

create index members_name_idx on public.members (last_name, first_name);
create index members_status_idx on public.members (status);
create index members_created_by_idx on public.members (created_by);

-- Keep updated_at current on every edit.
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger members_set_updated_at
  before update on public.members
  for each row execute function private.set_updated_at();

alter table public.members enable row level security;

create policy "Staff can view members"
  on public.members for select
  to authenticated
  using ((select private.is_staff()));

create policy "Staff can add members"
  on public.members for insert
  to authenticated
  with check ((select private.is_staff()));

create policy "Staff can update members"
  on public.members for update
  to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));

create policy "Admins can delete members"
  on public.members for delete
  to authenticated
  using ((select private.is_admin()));

revoke all on table public.members from anon, authenticated;
grant select, insert, update, delete on table public.members to authenticated;
