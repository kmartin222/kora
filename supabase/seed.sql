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

insert into vehicles (
  id, company_id, unit_number, vin, license_plate, plate_state, make, model, year,
  vehicle_type, sweeper_type, fuel_type, status, home_location_id, assigned_mechanic_membership_id,
  current_odometer, current_engine_hours, purchase_date, in_service_date,
  registration_expiration, insurance_expiration, last_inspection_date, last_service_date,
  next_service_mileage, next_service_date, notes
)
values
  ('d0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', '202', '1FVACWDT8KHKR1029', '7SWP202', 'CA',
   'Freightliner', 'M2 106', 2019, 'street_sweeper', 'mechanical_broom', 'diesel', 'available', 'a0000000-0000-0000-0000-000000000002', null,
   102340, 4821.5, '2019-02-10', '2019-03-01',
   '2027-02-28', '2026-12-31', current_date - 3, current_date - 21,
   107500, current_date + 40, 'Original broom motor; runs a bit loud on cold starts.'),
  ('d0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', '203', '1FVACWDT2KHKR1031', '7SWP203', 'CA',
   'Freightliner', 'M2 106', 2019, 'street_sweeper', 'mechanical_broom', 'diesel', 'out_of_service', 'a0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000002',
   93110, 4402.0, '2019-02-10', '2019-03-15',
   '2027-02-28', '2026-12-31', current_date - 9, current_date - 60,
   95000, current_date + 5, 'Transmission fault code — down until parts arrive.'),
  ('d0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', '207', '2NP2LJ0X8LM123456', '7SWP207', 'CA',
   'Peterbilt', '520', 2020, 'street_sweeper', 'regenerative_air', 'diesel', 'available', 'a0000000-0000-0000-0000-000000000002', null,
   64211, 2905.0, '2020-05-18', '2020-06-01',
   '2027-05-31', '2026-12-31', current_date - 1, current_date - 15,
   70000, current_date + 75, null),
  ('d0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', '209', '2NP2LJ0X0LM123458', '7SWP209', 'CA',
   'Peterbilt', '520', 2020, 'street_sweeper', 'vacuum', 'diesel', 'available', 'a0000000-0000-0000-0000-000000000003', null,
   71042, 3010.5, '2020-05-18', '2020-06-15',
   '2027-05-31', '2026-12-31', current_date - 6, current_date - 30,
   75000, current_date + 60, null),
  ('d0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000001', '214', '1FVACWDT5MHKR2044', '7SWP214', 'CA',
   'Freightliner', 'M2 106', 2021, 'street_sweeper', 'mechanical_broom', 'diesel', 'available', 'a0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000002',
   58213, 2210.0, '2021-01-08', '2021-02-01',
   '2027-01-31', '2026-12-31', current_date - 1, current_date - 45,
   62000, current_date + 10, null),
  ('d0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000001', 'SVC-1', '1FDXE4FS3KDC12345', '9MSV001', 'CA',
   'Ford', 'F-550 Service Truck', 2022, 'support_truck', null, 'gasoline', 'available', 'a0000000-0000-0000-0000-000000000002', null,
   21044, null, '2022-03-01', '2022-03-20',
   '2027-03-31', '2026-12-31', current_date - 30, current_date - 90,
   null, null, 'Rolling parts/tools truck for Denise.')
on conflict (id) do nothing;

update mechanic_details set assigned_service_vehicle_id = 'd0000000-0000-0000-0000-000000000006'
where membership_id = 'c0000000-0000-0000-0000-000000000002';

-- One vehicle carries an unresolved critical safety defect, purely to
-- exercise the QR-scan connect workflow's supervisor-override path against
-- real data (connect_driver_to_vehicle blocks it for a plain driver, allows
-- it for a supervisor/company_admin who supplies an override reason).
insert into defect_reports (id, company_id, vehicle_id, source_type, severity, status, description, reported_by)
values (
  '40000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001',
  'manual', 'critical', 'open',
  'Steering linkage play detected during pre-trip — do not operate until inspected by a mechanic.',
  'b0000000-0000-0000-0000-000000000001'
)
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
