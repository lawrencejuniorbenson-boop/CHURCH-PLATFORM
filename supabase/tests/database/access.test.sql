-- Access rules for staff and members. Run with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

-- Three accounts: an admin, a staff member, and a signed-up stranger.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'staff@example.com'),
  ('00000000-0000-0000-0000-00000000000c', 'stranger@example.com');

insert into public.staff (user_id, role, display_name) values
  ('00000000-0000-0000-0000-00000000000a', 'admin', 'Admin'),
  ('00000000-0000-0000-0000-00000000000b', 'staff', 'Staff');

insert into public.members (id, first_name, last_name, email) values
  ('10000000-0000-0000-0000-000000000001', 'Grace', 'Mensah', 'grace@example.com');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- Not signed in (anon) ----------------------------------------------------
set local role anon;
select throws_ok($$ select * from public.members $$, '42501', null,
  'anon cannot read members');
select throws_ok($$ insert into public.members (first_name, last_name) values ('X', 'Y') $$,
  '42501', null, 'anon cannot add members');
select throws_ok($$ select * from public.staff $$, '42501', null,
  'anon cannot read staff');
reset role;

-- Signed in but not staff --------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is((select count(*) from public.members), 0::bigint,
  'stranger sees no members');
select throws_ok($$ insert into public.members (first_name, last_name) values ('X', 'Y') $$,
  '42501', null, 'stranger cannot add members');
select is((select count(*) from public.staff), 0::bigint,
  'stranger sees no staff');
select throws_ok(
  $$ insert into public.staff (user_id, role) values ('00000000-0000-0000-0000-00000000000c', 'admin') $$,
  '42501', null, 'stranger cannot make themselves staff');
update public.members set notes = 'hacked' where id = '10000000-0000-0000-0000-000000000001';
reset role;
select is((select notes from public.members where id = '10000000-0000-0000-0000-000000000001'),
  null, 'stranger cannot edit members');

-- Staff ---------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*) from public.members), 1::bigint, 'staff can read members');
select lives_ok($$ insert into public.members (first_name, last_name) values ('Kofi', 'Asante') $$,
  'staff can add members');
select is((select created_by from public.members where first_name = 'Kofi'),
  '00000000-0000-0000-0000-00000000000b'::uuid, 'created_by is set to the staff user');
update public.members set phone = '0244000000' where id = '10000000-0000-0000-0000-000000000001';
select is((select phone from public.members where id = '10000000-0000-0000-0000-000000000001'),
  '0244000000', 'staff can edit members');
delete from public.members where id = '10000000-0000-0000-0000-000000000001';
select is((select count(*) from public.members where id = '10000000-0000-0000-0000-000000000001'),
  1::bigint, 'staff cannot delete members');
select throws_ok(
  $$ insert into public.staff (user_id, role) values ('00000000-0000-0000-0000-00000000000c', 'staff') $$,
  '42501', null, 'staff cannot add staff');
update public.staff set role = 'admin' where user_id = '00000000-0000-0000-0000-00000000000b';
reset role;
select is((select role::text from public.staff where user_id = '00000000-0000-0000-0000-00000000000b'),
  'staff', 'staff cannot promote themselves to admin');

-- Admin ---------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
delete from public.members where id = '10000000-0000-0000-0000-000000000001';
select is((select count(*) from public.members where id = '10000000-0000-0000-0000-000000000001'),
  0::bigint, 'admin can delete members');
select lives_ok(
  $$ insert into public.staff (user_id, role) values ('00000000-0000-0000-0000-00000000000c', 'staff') $$,
  'admin can add staff');
reset role;

-- Data rules ------------------------------------------------------------------
select throws_ok($$ insert into public.members (first_name, last_name) values ('  ', 'Y') $$,
  '23514', null, 'blank first name is rejected');
select throws_ok($$ insert into public.members (first_name, last_name, email) values ('A', 'B', 'not-an-email') $$,
  '23514', null, 'invalid email is rejected');
select ok(
  (select updated_at >= created_at from public.members where first_name = 'Kofi'),
  'updated_at is maintained');

select * from finish();
rollback;
