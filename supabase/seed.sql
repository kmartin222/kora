-- Demo/dev-only data. Applied by `supabase db reset` / `supabase db seed`,
-- never against a production project. Uses fixed, obviously-fake UUIDs so
-- the file is idempotent and easy to read/cross-reference.
--
-- Demo accounts (password for all: Demo1234!):
--   driver@demo.fleetguard.app      Marcus Webb      — Driver
--   mechanic@demo.fleetguard.app    Denise Park      — Mechanic
--   dispatcher@demo.fleetguard.app  Ray Alvarez      — Dispatcher
--   supervisor@demo.fleetguard.app  Priya Shah       — Fleet Manager
--   admin@demo.fleetguard.app       Alicia Chen      — Company Administrator
--
-- NOTE ON PORTABILITY: inserting directly into auth.users/auth.identities is
-- the standard way to seed demo logins for local `supabase start` /
-- `db reset` (see Supabase's own seeding docs). For a hosted project,
-- create equivalent accounts via the Admin API
-- (supabase.auth.admin.createUser) from a small trusted script instead —
-- never ship a raw-SQL auth.users insert against production.

-- company + locations -------------------------------------------------------

insert into companies (id, name, slug, status)
values ('a0000000-0000-0000-0000-000000000001', 'Sample Street Sweeping Co.', 'sample-sweeping', 'active')
on conflict (id) do nothing;

insert into company_locations (id, company_id, name, city, state, is_primary)
values
  ('a0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'Main Yard', 'Riverside', 'CA', true),
  ('a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'Harbor Yard', 'Long Beach', 'CA', false)
on conflict (id) do nothing;

-- demo users ------------------------------------------------------------
-- auth.users insert fires handle_new_auth_user(), which creates the
-- matching user_profiles row automatically.

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
values
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated',
   'driver@demo.fleetguard.app', crypt('Demo1234!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Marcus Webb"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated',
   'mechanic@demo.fleetguard.app', crypt('Demo1234!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Denise Park"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated',
   'dispatcher@demo.fleetguard.app', crypt('Demo1234!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Ray Alvarez"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000004', 'authenticated', 'authenticated',
   'supervisor@demo.fleetguard.app', crypt('Demo1234!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Priya Shah"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000005', 'authenticated', 'authenticated',
   'admin@demo.fleetguard.app', crypt('Demo1234!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Alicia Chen"}', now(), now(), '', '', '', '')
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
  jsonb_build_object('sub', u.id::text, 'email', u.email),
  'email', now(), now(), now()
from auth.users u
where u.id in (
  'b0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002',
  'b0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000004',
  'b0000000-0000-0000-0000-000000000005'
)
on conflict do nothing;

-- memberships -------------------------------------------------------------

insert into user_company_memberships (id, user_id, company_id, role_id, status, primary_location_id, approved_by, approved_at)
select m.id, m.user_id, 'a0000000-0000-0000-0000-000000000001', r.id, 'active', m.location_id,
       'b0000000-0000-0000-0000-000000000005', now()
from (values
  ('c0000000-0000-0000-0000-000000000001'::uuid, 'b0000000-0000-0000-0000-000000000001'::uuid, 'driver', 'a0000000-0000-0000-0000-000000000002'::uuid),
  ('c0000000-0000-0000-0000-000000000002'::uuid, 'b0000000-0000-0000-0000-000000000002'::uuid, 'mechanic', 'a0000000-0000-0000-0000-000000000002'::uuid),
  ('c0000000-0000-0000-0000-000000000003'::uuid, 'b0000000-0000-0000-0000-000000000003'::uuid, 'dispatcher', 'a0000000-0000-0000-0000-000000000002'::uuid),
  ('c0000000-0000-0000-0000-000000000004'::uuid, 'b0000000-0000-0000-0000-000000000004'::uuid, 'supervisor', 'a0000000-0000-0000-0000-000000000002'::uuid),
  ('c0000000-0000-0000-0000-000000000005'::uuid, 'b0000000-0000-0000-0000-000000000005'::uuid, 'company_admin', 'a0000000-0000-0000-0000-000000000002'::uuid)
) as m(id, user_id, role_code, location_id)
join user_roles r on r.code = m.role_code::user_role_code
on conflict (id) do nothing;

insert into employee_details (membership_id, company_id, employee_number, job_title, home_location_id, hire_date)
values
  ('c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'EMP-1001', 'Driver', 'a0000000-0000-0000-0000-000000000002', '2022-03-01'),
  ('c0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'EMP-1002', 'Lead Mechanic', 'a0000000-0000-0000-0000-000000000002', '2020-06-15'),
  ('c0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'EMP-1003', 'Dispatcher', 'a0000000-0000-0000-0000-000000000002', '2021-09-10'),
  ('c0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', 'EMP-1004', 'Fleet Manager', 'a0000000-0000-0000-0000-000000000002', '2019-01-20'),
  ('c0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000001', 'EMP-1000', 'Company Administrator', 'a0000000-0000-0000-0000-000000000002', '2018-05-01')
on conflict (membership_id) do nothing;

insert into driver_details (membership_id, company_id, license_number, license_state, license_class, license_expires_on)
values ('c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'D1234567', 'CA', 'Class B', '2027-03-01')
on conflict (membership_id) do nothing;

insert into mechanic_details (membership_id, company_id, specialty, ase_certified)
values ('c0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'Hydraulics & sweeper mechanisms', true)
on conflict (membership_id) do nothing;

-- vehicles ------------------------------------------------------------------

insert into vehicles (id, company_id, unit_number, vin, make, model, year, status, home_location_id, current_odometer)
values
  ('d0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', '202', '1FVACWDT8KHKR1029', 'Freightliner', 'M2 106', 2019, 'active', 'a0000000-0000-0000-0000-000000000002', 102340),
  ('d0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', '203', '1FVACWDT2KHKR1031', 'Freightliner', 'M2 106', 2019, 'out_of_service', 'a0000000-0000-0000-0000-000000000003', 93110),
  ('d0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', '207', '2NP2LJ0X8LM123456', 'Peterbilt', '520', 2020, 'active', 'a0000000-0000-0000-0000-000000000002', 64211),
  ('d0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', '209', '2NP2LJ0X0LM123458', 'Peterbilt', '520', 2020, 'active', 'a0000000-0000-0000-0000-000000000003', 71042),
  ('d0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000001', '214', '1FVACWDT5MHKR2044', 'Freightliner', 'M2 106', 2021, 'in_shop', 'a0000000-0000-0000-0000-000000000002', 58213)
on conflict (id) do nothing;

insert into vehicle_qr_codes (company_id, vehicle_id, code)
select 'a0000000-0000-0000-0000-000000000001', id, 'UNIT-' || unit_number from vehicles
where company_id = 'a0000000-0000-0000-0000-000000000001'
on conflict do nothing;

insert into vehicle_assignments (company_id, vehicle_id, driver_membership_id, start_date)
values ('a0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000005', 'c0000000-0000-0000-0000-000000000001', current_date - 30)
on conflict do nothing;

-- A day-in-the-life: driver's post-trip inspection flagged a leak, which
-- became a breakdown report, which dispatch routed to the mechanic as a
-- work order, and separately raised a damage report for the supervisor.

insert into inspections (id, company_id, vehicle_id, template_id, inspector_membership_id, category, status, odometer, submitted_at)
select 'e0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000005',
       t.id, 'c0000000-0000-0000-0000-000000000001', 'post_trip', 'flagged', 58213, now() - interval '1 day'
from inspection_templates t where t.company_id is null and t.category = 'post_trip'
on conflict (id) do nothing;

insert into breakdown_reports (id, company_id, vehicle_id, driver_membership_id, status, description, reported_at)
values (
  'f0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000005',
  'c0000000-0000-0000-0000-000000000001', 'dispatched',
  'Hydraulic leak under the broom arm, vehicle unsafe to continue route.', now() - interval '20 hours'
)
on conflict (id) do nothing;

insert into dispatch_decisions (company_id, breakdown_report_id, decided_by, outcome, assigned_mechanic_membership_id, notes)
values (
  'a0000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001',
  'b0000000-0000-0000-0000-000000000003', 'mechanic_dispatched', 'c0000000-0000-0000-0000-000000000002',
  'Sent Denise to Main Yard bay 3 — unit towed in.'
)
on conflict do nothing;

insert into work_orders (id, company_id, vehicle_id, opened_from, source_breakdown_id, assigned_mechanic_membership_id, status, summary)
values (
  '10000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000005',
  'breakdown', 'f0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000002', 'in_progress',
  'Hydraulic leak — broom arm'
)
on conflict (id) do nothing;

insert into damage_reports (id, company_id, vehicle_id, source_type, source_breakdown_id, reported_by, description)
values (
  '20000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000005',
  'breakdown_report', 'f0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
  'Hydraulic fluid staining on the frame near the broom arm mount, possible impact damage.'
)
on conflict (id) do nothing;
