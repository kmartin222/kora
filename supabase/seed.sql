-- Demo/dev-only data. Applied by `supabase db reset` / `supabase db seed`,
-- never against a production project. Uses fixed, obviously-fake UUIDs so
-- the file is idempotent and easy to read/cross-reference.
--
-- Demo accounts (password for all: Demo1234!):
--   driver@demo.fleetguard.app      Marcus Webb      — Driver              (active)
--   mechanic@demo.fleetguard.app    Denise Park      — Mechanic            (active)
--   dispatcher@demo.fleetguard.app  Ray Alvarez      — Dispatcher          (active)
--   supervisor@demo.fleetguard.app  Priya Shah       — Fleet Manager       (active)
--   admin@demo.fleetguard.app       Alicia Chen      — Company Administrator (active)
--   sofia.martinez@demo.fleetguard.app  Sofia Martinez — Dispatcher        (pending_approval)
--   tom.nguyen@demo.fleetguard.app      Tom Nguyen     — Mechanic          (suspended)
-- Plus one outstanding invitation (Kevin Ortiz, driver — never accepted, so
-- no account exists yet) to exercise "reset invitation" against real data.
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
-- matching user_profiles row automatically from first_name/last_name in
-- raw_user_meta_data.

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
values
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated',
   'driver@demo.fleetguard.app', crypt('Demo1234!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"first_name":"Marcus","last_name":"Webb","preferred_name":"Marc"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated',
   'mechanic@demo.fleetguard.app', crypt('Demo1234!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"first_name":"Denise","last_name":"Park"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated',
   'dispatcher@demo.fleetguard.app', crypt('Demo1234!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"first_name":"Ray","last_name":"Alvarez"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000004', 'authenticated', 'authenticated',
   'supervisor@demo.fleetguard.app', crypt('Demo1234!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"first_name":"Priya","last_name":"Shah"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000005', 'authenticated', 'authenticated',
   'admin@demo.fleetguard.app', crypt('Demo1234!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"first_name":"Alicia","last_name":"Chen"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000006', 'authenticated', 'authenticated',
   'sofia.martinez@demo.fleetguard.app', crypt('Demo1234!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"first_name":"Sofia","last_name":"Martinez"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000007', 'authenticated', 'authenticated',
   'tom.nguyen@demo.fleetguard.app', crypt('Demo1234!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"first_name":"Tom","last_name":"Nguyen"}', now(), now(), '', '', '', '')
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
  jsonb_build_object('sub', u.id::text, 'email', u.email),
  'email', now(), now(), now()
from auth.users u
where u.id in (
  'b0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002',
  'b0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000004',
  'b0000000-0000-0000-0000-000000000005', 'b0000000-0000-0000-0000-000000000006',
  'b0000000-0000-0000-0000-000000000007'
)
on conflict do nothing;

-- memberships -------------------------------------------------------------

insert into user_company_memberships (id, user_id, company_id, role_id, status, primary_location_id, approved_by, approved_at)
select m.id, m.user_id, 'a0000000-0000-0000-0000-000000000001', r.id, m.status::membership_status, m.location_id,
       case when m.status = 'active' then 'b0000000-0000-0000-0000-000000000005'::uuid else null end,
       case when m.status = 'active' then now() else null end
from (values
  ('c0000000-0000-0000-0000-000000000001'::uuid, 'b0000000-0000-0000-0000-000000000001'::uuid, 'driver', 'a0000000-0000-0000-0000-000000000002'::uuid, 'active'),
  ('c0000000-0000-0000-0000-000000000002'::uuid, 'b0000000-0000-0000-0000-000000000002'::uuid, 'mechanic', 'a0000000-0000-0000-0000-000000000002'::uuid, 'active'),
  ('c0000000-0000-0000-0000-000000000003'::uuid, 'b0000000-0000-0000-0000-000000000003'::uuid, 'dispatcher', 'a0000000-0000-0000-0000-000000000002'::uuid, 'active'),
  ('c0000000-0000-0000-0000-000000000004'::uuid, 'b0000000-0000-0000-0000-000000000004'::uuid, 'supervisor', 'a0000000-0000-0000-0000-000000000002'::uuid, 'active'),
  ('c0000000-0000-0000-0000-000000000005'::uuid, 'b0000000-0000-0000-0000-000000000005'::uuid, 'company_admin', 'a0000000-0000-0000-0000-000000000002'::uuid, 'active'),
  ('c0000000-0000-0000-0000-000000000006'::uuid, 'b0000000-0000-0000-0000-000000000006'::uuid, 'dispatcher', 'a0000000-0000-0000-0000-000000000003'::uuid, 'pending_approval')
) as m(id, user_id, role_code, location_id, status)
join user_roles r on r.code = m.role_code::user_role_code
on conflict (id) do nothing;

-- Tom's row starts life already suspended for the demo, so the stamped
-- suspension columns are supplied directly on insert (the
-- stamp_membership_transition trigger only fires on a status-changing
-- UPDATE, and the status-consistency CHECK constraint requires suspended_at
-- to be present the moment the row exists in that state).
insert into user_company_memberships (
  id, user_id, company_id, role_id, status, primary_location_id,
  approved_by, approved_at, suspended_by, suspended_at, suspension_reason
)
select 'c0000000-0000-0000-0000-000000000007', 'b0000000-0000-0000-0000-000000000007', 'a0000000-0000-0000-0000-000000000001',
       r.id, 'suspended', 'a0000000-0000-0000-0000-000000000002',
       'b0000000-0000-0000-0000-000000000005', now() - interval '10 days',
       'b0000000-0000-0000-0000-000000000005', now() - interval '3 days',
       'Failed a random drug test; pending HR review before reinstatement.'
from user_roles r where r.code = 'mechanic'
on conflict (id) do nothing;

insert into employee_details (
  membership_id, company_id, employee_number, job_title, home_location_id, hire_date, shift,
  supervisor_membership_id, emergency_contact_name, emergency_contact_phone, emergency_contact_relationship
)
values
  ('c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'EMP-1001', 'Driver', 'a0000000-0000-0000-0000-000000000002', '2022-03-01', 'day',
   'c0000000-0000-0000-0000-000000000004', 'Elena Webb', '(555) 812-3344', 'Spouse'),
  ('c0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'EMP-1002', 'Lead Mechanic', 'a0000000-0000-0000-0000-000000000002', '2020-06-15', 'day',
   'c0000000-0000-0000-0000-000000000004', 'Michael Park', '(555) 719-2201', 'Spouse'),
  ('c0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'EMP-1003', 'Dispatcher', 'a0000000-0000-0000-0000-000000000002', '2021-09-10', 'day',
   'c0000000-0000-0000-0000-000000000004', 'Carla Alvarez', '(555) 664-9981', 'Sister'),
  ('c0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', 'EMP-1004', 'Fleet Manager', 'a0000000-0000-0000-0000-000000000002', '2019-01-20', 'day',
   null, 'Raj Shah', '(555) 502-7734', 'Spouse'),
  ('c0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000001', 'EMP-1000', 'Company Administrator', 'a0000000-0000-0000-0000-000000000002', '2018-05-01', 'day',
   null, 'David Chen', '(555) 447-1120', 'Spouse'),
  ('c0000000-0000-0000-0000-000000000007', 'a0000000-0000-0000-0000-000000000001', 'EMP-1006', 'Mechanic', 'a0000000-0000-0000-0000-000000000002', '2023-02-14', 'night',
   'c0000000-0000-0000-0000-000000000004', 'Linh Nguyen', '(555) 331-8820', 'Spouse')
on conflict (membership_id) do nothing;

insert into driver_details (
  membership_id, company_id, license_number, license_state, license_class, license_expires_on,
  cdl_status, cdl_class, cdl_endorsements, approved_vehicle_types, medical_cert_expires_on,
  training_status, training_completed_at, driver_status
)
values (
  'c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001',
  'D1234567', 'CA', 'Class B', '2027-03-01',
  'licensed', 'B', array['air_brakes', 'tank_vehicle'], array['street_sweeper', 'support_truck']::vehicle_type[], '2026-11-15',
  'completed', '2022-03-05', 'active'
)
on conflict (membership_id) do nothing;

insert into mechanic_details (
  membership_id, company_id, mechanic_employee_id, ase_certified, areas_of_expertise,
  on_call, normal_work_schedule, assigned_service_vehicle_id
)
values
  ('c0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'MECH-01', true,
   array['Hydraulics', 'Sweeper mechanisms', 'Brake systems'], true, 'Mon–Fri, 6:00 AM–2:30 PM', null),
  ('c0000000-0000-0000-0000-000000000007', 'a0000000-0000-0000-0000-000000000001', 'MECH-02', false,
   array['Electrical systems'], false, 'Sun–Thu, 9:00 PM–5:30 AM', null)
on conflict (membership_id) do nothing;

insert into mechanic_certifications (membership_id, company_id, certification_name, issuing_organization, issued_on, expires_on)
values
  ('c0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'ASE Medium/Heavy Truck Brakes (T4)', 'ASE', '2021-04-01', '2027-04-01'),
  ('c0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'ASE Medium/Heavy Truck Hydraulics (T6)', 'ASE', '2021-04-01', '2027-04-01'),
  ('c0000000-0000-0000-0000-000000000007', 'a0000000-0000-0000-0000-000000000001', 'EPA 609 Refrigerant Handling', 'EPA', '2023-05-10', '2026-05-10');

insert into mechanic_repair_categories (membership_id, company_id, maintenance_type_id)
select 'c0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', id
from maintenance_types where company_id is null and name in ('Oil & Filter Change', 'Brake Service', 'Sweeper Broom Replacement')
on conflict do nothing;

-- One outstanding admin-initiated invitation that was never accepted — a
-- realistic target for the "reset invitation" admin action.
insert into employee_invitations (id, company_id, email, role_id, token_hash, invited_by, expires_at)
select '30000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'kevin.ortiz@example.com', r.id,
       encode(digest('demo-unused-token', 'sha256'), 'hex'), 'b0000000-0000-0000-0000-000000000005', now() + interval '10 days'
from user_roles r where r.code = 'driver'
on conflict (id) do nothing;

-- vehicles ------------------------------------------------------------------

insert into vehicles (id, company_id, unit_number, vin, make, model, year, status, home_location_id, current_odometer)
values
  ('d0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', '202', '1FVACWDT8KHKR1029', 'Freightliner', 'M2 106', 2019, 'active', 'a0000000-0000-0000-0000-000000000002', 102340),
  ('d0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', '203', '1FVACWDT2KHKR1031', 'Freightliner', 'M2 106', 2019, 'out_of_service', 'a0000000-0000-0000-0000-000000000003', 93110),
  ('d0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', '207', '2NP2LJ0X8LM123456', 'Peterbilt', '520', 2020, 'active', 'a0000000-0000-0000-0000-000000000002', 64211),
  ('d0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', '209', '2NP2LJ0X0LM123458', 'Peterbilt', '520', 2020, 'active', 'a0000000-0000-0000-0000-000000000003', 71042),
  ('d0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000001', '214', '1FVACWDT5MHKR2044', 'Freightliner', 'M2 106', 2021, 'in_shop', 'a0000000-0000-0000-0000-000000000002', 58213),
  ('d0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000001', 'SVC-1', '1FDXE4FS3KDC12345', 'Ford', 'F-550 Service Truck', 2022, 'active', 'a0000000-0000-0000-0000-000000000002', 21044)
on conflict (id) do nothing;

update mechanic_details set assigned_service_vehicle_id = 'd0000000-0000-0000-0000-000000000006'
where membership_id = 'c0000000-0000-0000-0000-000000000002';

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
