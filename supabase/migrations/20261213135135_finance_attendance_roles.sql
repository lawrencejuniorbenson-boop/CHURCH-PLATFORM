-- Finance (income, expenses, categories), attendance, church settings,
-- a treasurer role, and admin staff management.
--
-- Access model (in addition to the first migration):
--   * treasurer: a staff member who can also see and record finances.
--   * Finance (income, expenses, categories, reports): admin + treasurer only.
--     Ordinary staff cannot see who gave what.
--   * Attendance: all staff can record; only admins delete.
--   * Settings: all staff can read; only admins change.
--   * Deleting any financial record: admin only.

-- ---------------------------------------------------------------------------
-- Treasurer role
-- ---------------------------------------------------------------------------
alter type public.staff_role add value if not exists 'treasurer';

-- Compares as text so this works in the same transaction that adds the value.
create function private.can_manage_finance()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.staff
    where user_id = (select auth.uid())
      and role::text in ('admin', 'treasurer')
  );
$$;

revoke all on function private.can_manage_finance() from public;
grant execute on function private.can_manage_finance() to authenticated;

-- ---------------------------------------------------------------------------
-- Church settings (exactly one row)
-- ---------------------------------------------------------------------------
create table public.church_settings (
  id boolean primary key default true check (id),
  church_name text not null default 'Our Church'
    check (length(btrim(church_name)) between 1 and 120),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  updated_at timestamptz not null default now()
);

insert into public.church_settings default values;

alter table public.church_settings enable row level security;

create policy "Staff can view settings"
  on public.church_settings for select
  to authenticated
  using ((select private.is_staff()));

create policy "Admins can change settings"
  on public.church_settings for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

revoke all on table public.church_settings from anon, authenticated;
grant select, update on table public.church_settings to authenticated;

create trigger church_settings_set_updated_at
  before update on public.church_settings
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Finance categories
-- ---------------------------------------------------------------------------
create type public.finance_kind as enum ('income', 'expense');

create type public.payment_method as enum (
  'cash',
  'mobile_money',
  'bank_transfer',
  'cheque',
  'card',
  'other'
);

create table public.finance_categories (
  id uuid primary key default gen_random_uuid(),
  kind public.finance_kind not null,
  name text not null check (length(btrim(name)) between 1 and 80),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  -- Lets income/expense rows check that their category has the right kind.
  unique (id, kind)
);

create unique index finance_categories_kind_name_key
  on public.finance_categories (kind, lower(name));

insert into public.finance_categories (kind, name) values
  ('income', 'Tithe'),
  ('income', 'Offering'),
  ('income', 'Thanksgiving'),
  ('income', 'Special donation'),
  ('income', 'Pledge'),
  ('income', 'Fundraising'),
  ('income', 'Other income'),
  ('expense', 'Salaries & allowances'),
  ('expense', 'Utilities'),
  ('expense', 'Rent & maintenance'),
  ('expense', 'Ministry & outreach'),
  ('expense', 'Welfare & benevolence'),
  ('expense', 'Equipment'),
  ('expense', 'Administration'),
  ('expense', 'Other expense');

alter table public.finance_categories enable row level security;

-- All staff can read category names (needed for forms); finance roles manage.
create policy "Staff can view categories"
  on public.finance_categories for select
  to authenticated
  using ((select private.is_staff()));

create policy "Finance roles can add categories"
  on public.finance_categories for insert
  to authenticated
  with check ((select private.can_manage_finance()));

create policy "Finance roles can update categories"
  on public.finance_categories for update
  to authenticated
  using ((select private.can_manage_finance()))
  with check ((select private.can_manage_finance()));

-- No delete policy: categories in use are deactivated instead, so history
-- keeps its labels.

revoke all on table public.finance_categories from anon, authenticated;
grant select, insert, update on table public.finance_categories to authenticated;

-- ---------------------------------------------------------------------------
-- Income
-- ---------------------------------------------------------------------------
create table public.incomes (
  id uuid primary key default gen_random_uuid(),
  received_on date not null default current_date,
  category_id uuid not null,
  kind public.finance_kind not null default 'income' check (kind = 'income'),
  amount numeric(14, 2) not null check (amount > 0),
  member_id uuid references public.members (id) on delete set null,
  payment_method public.payment_method not null default 'cash',
  reference text check (length(reference) <= 120),
  notes text check (length(notes) <= 2000),
  recorded_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (category_id, kind)
    references public.finance_categories (id, kind) on delete restrict
);

create index incomes_received_on_idx on public.incomes (received_on desc);
create index incomes_category_idx on public.incomes (category_id, kind);
create index incomes_member_idx on public.incomes (member_id);
create index incomes_recorded_by_idx on public.incomes (recorded_by);

create trigger incomes_set_updated_at
  before update on public.incomes
  for each row execute function private.set_updated_at();

alter table public.incomes enable row level security;

create policy "Finance roles can view income"
  on public.incomes for select
  to authenticated
  using ((select private.can_manage_finance()));

create policy "Finance roles can record income"
  on public.incomes for insert
  to authenticated
  with check ((select private.can_manage_finance()));

create policy "Finance roles can update income"
  on public.incomes for update
  to authenticated
  using ((select private.can_manage_finance()))
  with check ((select private.can_manage_finance()));

create policy "Admins can delete income"
  on public.incomes for delete
  to authenticated
  using ((select private.is_admin()));

revoke all on table public.incomes from anon, authenticated;
grant select, insert, update, delete on table public.incomes to authenticated;

-- ---------------------------------------------------------------------------
-- Expenses
-- ---------------------------------------------------------------------------
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null default current_date,
  category_id uuid not null,
  kind public.finance_kind not null default 'expense' check (kind = 'expense'),
  amount numeric(14, 2) not null check (amount > 0),
  payee text check (length(payee) <= 120),
  payment_method public.payment_method not null default 'cash',
  reference text check (length(reference) <= 120),
  notes text check (length(notes) <= 2000),
  recorded_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (category_id, kind)
    references public.finance_categories (id, kind) on delete restrict
);

create index expenses_spent_on_idx on public.expenses (spent_on desc);
create index expenses_category_idx on public.expenses (category_id, kind);
create index expenses_recorded_by_idx on public.expenses (recorded_by);

create trigger expenses_set_updated_at
  before update on public.expenses
  for each row execute function private.set_updated_at();

alter table public.expenses enable row level security;

create policy "Finance roles can view expenses"
  on public.expenses for select
  to authenticated
  using ((select private.can_manage_finance()));

create policy "Finance roles can record expenses"
  on public.expenses for insert
  to authenticated
  with check ((select private.can_manage_finance()));

create policy "Finance roles can update expenses"
  on public.expenses for update
  to authenticated
  using ((select private.can_manage_finance()))
  with check ((select private.can_manage_finance()));

create policy "Admins can delete expenses"
  on public.expenses for delete
  to authenticated
  using ((select private.is_admin()));

revoke all on table public.expenses from anon, authenticated;
grant select, insert, update, delete on table public.expenses to authenticated;

-- ---------------------------------------------------------------------------
-- Reports. SECURITY INVOKER: they run as the caller, so the RLS above
-- decides what they can add up (non-finance staff get zeros).
-- ---------------------------------------------------------------------------
create function public.finance_monthly_totals(p_from date, p_to date)
returns table (month date, income numeric, expense numeric)
language sql
stable
security invoker
set search_path = ''
as $$
  with months as (
    select generate_series(
      date_trunc('month', p_from)::date,
      date_trunc('month', p_to)::date,
      interval '1 month'
    )::date as month
  )
  select
    m.month,
    coalesce((select sum(i.amount) from public.incomes i
              where i.received_on >= greatest(m.month, p_from)
                and i.received_on <= least((m.month + interval '1 month - 1 day')::date, p_to)), 0),
    coalesce((select sum(e.amount) from public.expenses e
              where e.spent_on >= greatest(m.month, p_from)
                and e.spent_on <= least((m.month + interval '1 month - 1 day')::date, p_to)), 0)
  from months m
  order by m.month;
$$;

create function public.finance_category_totals(p_from date, p_to date)
returns table (kind public.finance_kind, category text, total numeric, entries bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select 'income'::public.finance_kind, c.name, sum(i.amount), count(*)
  from public.incomes i
  join public.finance_categories c on c.id = i.category_id
  where i.received_on between p_from and p_to
  group by c.name
  union all
  select 'expense'::public.finance_kind, c.name, sum(e.amount), count(*)
  from public.expenses e
  join public.finance_categories c on c.id = e.category_id
  where e.spent_on between p_from and p_to
  group by c.name
  order by 1, 3 desc;
$$;

revoke all on function public.finance_monthly_totals(date, date) from public, anon;
revoke all on function public.finance_category_totals(date, date) from public, anon;
grant execute on function public.finance_monthly_totals(date, date) to authenticated;
grant execute on function public.finance_category_totals(date, date) to authenticated;

-- ---------------------------------------------------------------------------
-- Attendance (headcounts per service or meeting)
-- ---------------------------------------------------------------------------
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  held_on date not null default current_date,
  service_name text not null default 'Sunday Service'
    check (length(btrim(service_name)) between 1 and 120),
  men integer not null default 0 check (men between 0 and 100000),
  women integer not null default 0 check (women between 0 and 100000),
  children integer not null default 0 check (children between 0 and 100000),
  first_timers integer not null default 0 check (first_timers between 0 and 100000),
  total integer generated always as (men + women + children) stored,
  notes text check (length(notes) <= 2000),
  recorded_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index attendance_held_on_idx on public.attendance (held_on desc);
create index attendance_recorded_by_idx on public.attendance (recorded_by);

create trigger attendance_set_updated_at
  before update on public.attendance
  for each row execute function private.set_updated_at();

alter table public.attendance enable row level security;

create policy "Staff can view attendance"
  on public.attendance for select
  to authenticated
  using ((select private.is_staff()));

create policy "Staff can record attendance"
  on public.attendance for insert
  to authenticated
  with check ((select private.is_staff()));

create policy "Staff can update attendance"
  on public.attendance for update
  to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));

create policy "Admins can delete attendance"
  on public.attendance for delete
  to authenticated
  using ((select private.is_admin()));

revoke all on table public.attendance from anon, authenticated;
grant select, insert, update, delete on table public.attendance to authenticated;

-- ---------------------------------------------------------------------------
-- Staff management: admins add an existing account to the staff list by
-- email. auth.users is not readable through the API, so this needs
-- SECURITY DEFINER; it checks the caller is an admin before doing anything.
-- ---------------------------------------------------------------------------
create function public.add_staff_by_email(
  p_email text,
  p_role public.staff_role,
  p_display_name text default null
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  if not private.is_admin() then
    raise exception 'Only administrators can add staff' using errcode = '42501';
  end if;

  select id into v_user_id
  from auth.users
  where lower(email) = lower(btrim(p_email));

  if v_user_id is null then
    raise exception 'No account exists with that email' using errcode = 'P0002';
  end if;

  insert into public.staff (user_id, role, display_name)
  values (v_user_id, p_role, nullif(btrim(p_display_name), ''))
  on conflict (user_id) do update
    set role = excluded.role,
        display_name = coalesce(excluded.display_name, public.staff.display_name);

  return v_user_id;
end;
$$;

revoke all on function public.add_staff_by_email(text, public.staff_role, text) from public, anon;
grant execute on function public.add_staff_by_email(text, public.staff_role, text) to authenticated;

-- Staff list with emails, for the admin staff page. Non-admins get nothing.
create function public.list_staff()
returns table (
  user_id uuid,
  email text,
  role public.staff_role,
  display_name text,
  created_at timestamptz,
  last_sign_in_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.user_id, u.email::text, s.role, s.display_name, s.created_at, u.last_sign_in_at
  from public.staff s
  join auth.users u on u.id = s.user_id
  where private.is_admin()
  order by s.role, coalesce(s.display_name, u.email);
$$;

revoke all on function public.list_staff() from public, anon;
grant execute on function public.list_staff() to authenticated;

-- Never let the last admin be removed or demoted, or no one can manage staff.
create function private.keep_one_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'admin'
     and (tg_op = 'DELETE' or new.role <> 'admin')
     and not exists (
       select 1 from public.staff
       where role = 'admin' and user_id <> old.user_id
     ) then
    raise exception 'There must always be at least one administrator'
      using errcode = '23514';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger staff_keep_one_admin
  before update or delete on public.staff
  for each row execute function private.keep_one_admin();
