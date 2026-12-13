-- Access rules for finance, attendance, settings and staff management.
begin;
create extension if not exists pgtap with schema extensions;
select plan(31);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'staff@example.com'),
  ('00000000-0000-0000-0000-00000000000c', 'stranger@example.com'),
  ('00000000-0000-0000-0000-00000000000d', 'treasurer@example.com');

insert into public.staff (user_id, role) values
  ('00000000-0000-0000-0000-00000000000a', 'admin'),
  ('00000000-0000-0000-0000-00000000000b', 'staff'),
  ('00000000-0000-0000-0000-00000000000d', 'treasurer');

insert into public.members (id, first_name, last_name) values
  ('10000000-0000-0000-0000-000000000001', 'Grace', 'Mensah');

create function pg_temp.cat(k text, n text) returns uuid language sql as $$
  select id from public.finance_categories where kind = k::public.finance_kind and name = n;
$$;

insert into public.incomes (id, category_id, amount, member_id, received_on) values
  ('20000000-0000-0000-0000-000000000001', pg_temp.cat('income', 'Tithe'), 100.00,
   '10000000-0000-0000-0000-000000000001', '2026-01-15');
insert into public.expenses (id, category_id, amount, payee, spent_on) values
  ('30000000-0000-0000-0000-000000000001', pg_temp.cat('expense', 'Utilities'), 40.50,
   'Power company', '2026-01-20');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- anon ------------------------------------------------------------------------
set local role anon;
select throws_ok($$ select * from public.incomes $$, '42501', null, 'anon cannot read income');
select throws_ok($$ select * from public.expenses $$, '42501', null, 'anon cannot read expenses');
select throws_ok($$ select * from public.attendance $$, '42501', null, 'anon cannot read attendance');
select throws_ok($$ select public.finance_monthly_totals('2026-01-01', '2026-12-31') $$, '42501', null,
  'anon cannot run finance reports');
select throws_ok($$ select public.list_staff() $$, '42501', null, 'anon cannot list staff');
reset role;

-- stranger --------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is((select count(*) from public.incomes), 0::bigint, 'stranger sees no income');
select is((select count(*) from public.attendance), 0::bigint, 'stranger sees no attendance');
select is((select count(*) from public.church_settings), 0::bigint, 'stranger sees no settings');
select throws_ok($$ select public.add_staff_by_email('stranger@example.com', 'admin') $$,
  '42501', null, 'stranger cannot add themselves as staff');
reset role;

-- ordinary staff ----------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*) from public.incomes), 0::bigint, 'staff cannot see income');
select is((select count(*) from public.expenses), 0::bigint, 'staff cannot see expenses');
select throws_ok(
  $$ insert into public.incomes (category_id, amount) values (pg_temp.cat('income', 'Offering'), 5) $$,
  '42501', null, 'staff cannot record income');
select is((select sum(income) from public.finance_monthly_totals('2026-01-01', '2026-01-31')),
  0::numeric, 'staff get zero totals from reports');
select lives_ok(
  $$ insert into public.attendance (held_on, men, women, children) values ('2026-01-04', 10, 12, 5) $$,
  'staff can record attendance');
select is((select total from public.attendance where held_on = '2026-01-04'), 27,
  'attendance total is calculated');
select is((select count(*) from public.church_settings), 1::bigint, 'staff can read settings');
update public.church_settings set church_name = 'Hacked';
select is((select count(*) from public.list_staff()), 0::bigint, 'staff cannot list staff emails');
reset role;
select is((select church_name from public.church_settings), 'Our Church', 'staff cannot change settings');

-- treasurer -------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select is((select count(*) from public.incomes), 1::bigint, 'treasurer can see income');
select lives_ok(
  $$ insert into public.incomes (category_id, amount, received_on) values (pg_temp.cat('income', 'Offering'), 250.25, '2026-01-04') $$,
  'treasurer can record income');
select throws_ok(
  $$ insert into public.incomes (category_id, amount) values (pg_temp.cat('expense', 'Utilities'), 5) $$,
  '23503', null, 'income cannot use an expense category');
select throws_ok(
  $$ insert into public.expenses (category_id, amount) values (pg_temp.cat('expense', 'Utilities'), 0) $$,
  '23514', null, 'amount must be positive');
select is(
  (select income from public.finance_monthly_totals('2026-01-01', '2026-01-31')),
  350.25::numeric, 'monthly income total');
select is(
  (select expense from public.finance_monthly_totals('2026-01-01', '2026-01-31')),
  40.50::numeric, 'monthly expense total');
select is(
  (select total from public.finance_category_totals('2026-01-01', '2026-01-31') where category = 'Tithe'),
  100.00::numeric, 'category total');
delete from public.incomes where id = '20000000-0000-0000-0000-000000000001';
select is((select count(*) from public.incomes where id = '20000000-0000-0000-0000-000000000001'),
  1::bigint, 'treasurer cannot delete income');
reset role;

-- admin -----------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
delete from public.incomes where id = '20000000-0000-0000-0000-000000000001';
select is((select count(*) from public.incomes where id = '20000000-0000-0000-0000-000000000001'),
  0::bigint, 'admin can delete income');
select lives_ok($$ select public.add_staff_by_email('STRANGER@example.com', 'staff', 'New Person') $$,
  'admin can add staff by email (case-insensitive)');
select is((select count(*) from public.list_staff()), 4::bigint, 'admin can list staff');
select throws_ok(
  $$ update public.staff set role = 'staff' where user_id = '00000000-0000-0000-0000-00000000000a' $$,
  '23514', null, 'the last admin cannot be demoted');
reset role;

-- members keep their giving history when deleted --------------------------------
insert into public.incomes (id, category_id, amount, member_id) values
  ('20000000-0000-0000-0000-000000000009', pg_temp.cat('income', 'Tithe'), 10,
   '10000000-0000-0000-0000-000000000001');
delete from public.members where id = '10000000-0000-0000-0000-000000000001';
select is(
  (select member_id from public.incomes where id = '20000000-0000-0000-0000-000000000009'),
  null, 'income is kept (unlinked) when its member is deleted');

select * from finish();
rollback;
