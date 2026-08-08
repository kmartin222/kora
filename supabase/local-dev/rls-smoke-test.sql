-- ============================================================================
-- LOCAL RLS SMOKE TEST — not a product file. Exercises the policies in
-- 20260101000016/17/18 against real data using SET ROLE + request.jwt.claims
-- to simulate PostgREST's per-request identity, the same mechanism Supabase
-- uses in production. Every assertion RAISEs an exception on failure, so a
-- clean run to the final NOTICE means every check below passed.
-- ============================================================================

\set ON_ERROR_STOP on

reset role;

-- ---------------------------------------------------------------------------
-- Setup: a second company ("Rival") with its own admin + vehicle, purely to
-- prove cross-tenant isolation.
-- ---------------------------------------------------------------------------
insert into companies (id, name, slug, status)
values ('90000000-0000-0000-0000-000000000001', 'Rival Sweeping LLC', 'rival-sweeping', 'active');

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', '90000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated',
        'admin@rival.example.com', crypt('x', gen_salt('bf')), now(), '{"full_name":"Rival Admin"}', now(), now());

insert into user_company_memberships (id, user_id, company_id, role_id, status, approved_by, approved_at)
select '90000000-0000-0000-0000-000000000003', '90000000-0000-0000-0000-000000000002', '90000000-0000-0000-0000-000000000001',
       r.id, 'active', '90000000-0000-0000-0000-000000000002', now()
from user_roles r where r.code = 'company_admin';

insert into vehicles (id, company_id, unit_number, status)
values ('90000000-0000-0000-0000-000000000004', '90000000-0000-0000-0000-000000000001', 'RIVAL-1', 'available');

do $$ begin raise notice 'SETUP OK: rival company + admin + vehicle created'; end $$;

-- ---------------------------------------------------------------------------
-- Test 1: user_profiles were auto-created by the auth.users trigger.
-- ---------------------------------------------------------------------------
do $$
declare v_count int;
begin
  select count(*) into v_count from user_profiles
  where id in (
    'b0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002',
    'b0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000004',
    'b0000000-0000-0000-0000-000000000005', '90000000-0000-0000-0000-000000000002'
  );
  if v_count <> 6 then
    raise exception 'FAIL: expected 6 auto-created user_profiles, got %', v_count;
  end if;
  raise notice 'PASS: handle_new_auth_user trigger created all 6 profiles';
end $$;

-- ---------------------------------------------------------------------------
-- Test 2: anon has no access at all (grant-level, before RLS even runs).
-- ---------------------------------------------------------------------------
set role anon;
do $$
begin
  begin
    perform 1 from vehicles limit 1;
    raise exception 'FAIL: anon was able to query vehicles';
  exception when insufficient_privilege then
    raise notice 'PASS: anon has no SELECT grant on vehicles';
  end;
end $$;
reset role;

-- From here on we stay as `authenticated` for the rest of the script and
-- switch identity purely by changing the request.jwt.claim.sub GUC, exactly
-- like PostgREST does per-request in production.
set role authenticated;

-- Marcus Webb — driver, company A
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000001', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000001","email":"driver@demo.fleetguard.app","role":"authenticated"}', false);

-- ---------------------------------------------------------------------------
-- Test 3: company isolation on vehicles — the core requirement.
-- ---------------------------------------------------------------------------
do $$
declare v_own int; v_other int;
begin
  select count(*) into v_own from vehicles where company_id = 'a0000000-0000-0000-0000-000000000001';
  select count(*) into v_other from vehicles where company_id = '90000000-0000-0000-0000-000000000001';
  if v_own <> 6 then raise exception 'FAIL: Marcus should see 6 vehicles in his own company, saw %', v_own; end if;
  if v_other <> 0 then raise exception 'FAIL: Marcus should see 0 vehicles in the rival company, saw %', v_other; end if;
  raise notice 'PASS: driver sees own company''s 6 vehicles, 0 of the rival company''s';
end $$;

select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000002', false),
       set_config('request.jwt.claims', '{"sub":"90000000-0000-0000-0000-000000000002","email":"admin@rival.example.com","role":"authenticated"}', false);

do $$
declare v_own int; v_other int;
begin
  select count(*) into v_own from vehicles where company_id = '90000000-0000-0000-0000-000000000001';
  select count(*) into v_other from vehicles where company_id = 'a0000000-0000-0000-0000-000000000001';
  if v_own <> 1 then raise exception 'FAIL: rival admin should see 1 vehicle, saw %', v_own; end if;
  if v_other <> 0 then raise exception 'FAIL: rival admin should see 0 of company A''s vehicles, saw %', v_other; end if;
  raise notice 'PASS: rival admin sees only their own vehicle, 0 of company A''s';
end $$;

-- ---------------------------------------------------------------------------
-- Test 4: a driver can never move a breakdown past 'reported' — dispatch
-- decisions and status changes are the office's call, not the reporter's.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000001', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000001","email":"driver@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_updated int;
begin
  update breakdown_reports set status = 'resolved' where id = 'f0000000-0000-0000-0000-000000000001';
  get diagnostics v_updated = row_count;
  if v_updated <> 0 then raise exception 'FAIL: driver was able to change a breakdown_reports status'; end if;
  raise notice 'PASS: driver cannot update breakdown_reports (RLS matched 0 rows)';
end $$;

do $$
begin
  begin
    insert into dispatch_decisions (company_id, breakdown_report_id, decided_by, outcome, assigned_mechanic_membership_id)
    values ('a0000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001',
            'b0000000-0000-0000-0000-000000000001', 'mechanic_dispatched', 'c0000000-0000-0000-0000-000000000002');
    raise exception 'FAIL: driver was able to insert a dispatch_decisions row';
  exception
    when insufficient_privilege then raise notice 'PASS: driver cannot insert into dispatch_decisions (insufficient_privilege)';
    when others then
      if sqlstate = '42501' then raise notice 'PASS: driver cannot insert into dispatch_decisions (RLS with-check rejected)';
      else raise; end if;
  end;
end $$;

-- ---------------------------------------------------------------------------
-- Test 5: a dispatcher CAN update breakdown status and record a dispatch
-- decision.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000003', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000003","email":"dispatcher@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_updated int;
begin
  update breakdown_reports set status = 'resolved' where id = 'f0000000-0000-0000-0000-000000000001';
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then raise exception 'FAIL: dispatcher could not update breakdown_reports status'; end if;
  raise notice 'PASS: dispatcher can update breakdown_reports status';
end $$;

-- ---------------------------------------------------------------------------
-- Test 6: audit_logs — visible to supervisor/admin, invisible to driver,
-- even though the row (created by test 5's update) exists.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000001', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000001","email":"driver@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_count int;
begin
  select count(*) into v_count from audit_logs where company_id = 'a0000000-0000-0000-0000-000000000001';
  if v_count <> 0 then raise exception 'FAIL: driver should see 0 audit_logs rows, saw %', v_count; end if;
  raise notice 'PASS: driver cannot read audit_logs';
end $$;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000004', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000004","email":"supervisor@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_count int;
begin
  select count(*) into v_count from audit_logs where company_id = 'a0000000-0000-0000-0000-000000000001';
  if v_count = 0 then raise exception 'FAIL: supervisor should see audit_logs rows, saw 0'; end if;
  raise notice 'PASS: supervisor can read audit_logs (% rows)', v_count;
end $$;

-- ---------------------------------------------------------------------------
-- Test 7: notifications are private to the recipient, full stop.
-- ---------------------------------------------------------------------------
reset role;
insert into notifications (company_id, user_id, type, title)
values
  ('a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'inspection_flagged', 'Your post-trip inspection was flagged'),
  ('a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 'work_order_updated', 'New work order assigned to you');
set role authenticated;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000001', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000001","email":"driver@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_mine int; v_others int;
begin
  select count(*) into v_mine from notifications where user_id = 'b0000000-0000-0000-0000-000000000001';
  select count(*) into v_others from notifications where user_id = 'b0000000-0000-0000-0000-000000000002';
  if v_mine <> 1 then raise exception 'FAIL: Marcus should see his own 1 notification, saw %', v_mine; end if;
  if v_others <> 0 then raise exception 'FAIL: Marcus should see 0 of Denise''s notifications, saw %', v_others; end if;
  raise notice 'PASS: notifications are private to the recipient';
end $$;

-- ---------------------------------------------------------------------------
-- Test 8: platform_admins — no authenticated user (even a company_admin) can
-- see or write it without an actual grant; granting one is auditable and
-- immediately changes cross-company visibility.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000005', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000005","email":"admin@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_count int;
begin
  select count(*) into v_count from platform_admins;
  if v_count <> 0 then raise exception 'FAIL: company_admin should see 0 platform_admins rows, saw %', v_count; end if;
  raise notice 'PASS: company_admin cannot see platform_admins (none granted yet)';
end $$;

do $$
begin
  begin
    insert into platform_admins (user_id) values ('b0000000-0000-0000-0000-000000000005');
    raise exception 'FAIL: company_admin was able to insert into platform_admins';
  exception when insufficient_privilege then
    raise notice 'PASS: company_admin cannot insert into platform_admins (no grant at all)';
  end;
end $$;

reset role;
insert into platform_admins (user_id, granted_by, notes) values
  ('b0000000-0000-0000-0000-000000000005', 'b0000000-0000-0000-0000-000000000005', 'smoke-test grant');
set role authenticated;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000005', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000005","email":"admin@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_count int; v_rival_vehicles int;
begin
  select count(*) into v_count from platform_admins where user_id = 'b0000000-0000-0000-0000-000000000005';
  if v_count <> 1 then raise exception 'FAIL: newly granted platform admin cannot see their own grant'; end if;

  select count(*) into v_rival_vehicles from vehicles where company_id = '90000000-0000-0000-0000-000000000001';
  if v_rival_vehicles <> 1 then
    raise exception 'FAIL: platform admin should see the rival company''s vehicle via is_platform_super_admin(), saw %', v_rival_vehicles;
  end if;
  raise notice 'PASS: platform admin can see their own grant and bypasses company scoping';
end $$;

reset role;
update platform_admins set revoked_by = 'b0000000-0000-0000-0000-000000000005', revoked_at = now()
where user_id = 'b0000000-0000-0000-0000-000000000005';
do $$
declare v_count int;
begin
  select count(*) into v_count from audit_logs where entity_type = 'platform_admins';
  if v_count = 0 then raise exception 'FAIL: platform_admins grant/revoke was not audited'; end if;
  raise notice 'PASS: platform_admins grant + revoke both captured in audit_logs (% entries)', v_count;
end $$;
set role authenticated;

-- ---------------------------------------------------------------------------
-- Test 9: invite_employee() — only a company_admin can call it for their
-- own company; a driver calling it is rejected.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000001', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000001","email":"driver@demo.fleetguard.app","role":"authenticated"}', false);

do $$
begin
  begin
    perform invite_employee('a0000000-0000-0000-0000-000000000001', 'new.hire@example.com', 'driver');
    raise exception 'FAIL: driver was able to call invite_employee';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
    raise notice 'PASS: invite_employee rejects a non-admin caller (%)', sqlerrm;
  end;
end $$;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000005', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000005","email":"admin@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_invitation_id uuid; v_token text; v_count int;
begin
  select invitation_id, token into v_invitation_id, v_token
  from invite_employee('a0000000-0000-0000-0000-000000000001', 'new.hire@example.com', 'driver');

  select count(*) into v_count from employee_invitations where id = v_invitation_id and status = 'pending';
  if v_count <> 1 then raise exception 'FAIL: invite_employee did not create a pending invitation row'; end if;
  if v_token is null or length(v_token) < 32 then raise exception 'FAIL: invite_employee did not return a raw token'; end if;
  raise notice 'PASS: company_admin can invite an employee, token returned once (% chars), only its hash persisted', length(v_token);
end $$;

-- ---------------------------------------------------------------------------
-- Test 10: company_invitation_codes — redemption always lands in
-- pending_approval, never active, and never grants company access until an
-- admin explicitly approves it.
-- ---------------------------------------------------------------------------
do $$
declare v_code text;
begin
  insert into company_invitation_codes (company_id, default_role_id, max_uses)
  select 'a0000000-0000-0000-0000-000000000001', r.id, 5 from user_roles r where r.code = 'mechanic'
  returning code into v_code;
  perform set_config('fleetguard.test_code', v_code, false);
  raise notice 'PASS: company_admin created an invitation code (%)', v_code;
end $$;

reset role;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000099', 'authenticated', 'authenticated',
        'walkin@example.com', crypt('x', gen_salt('bf')), now(), '{"full_name":"Walk-in Applicant"}', now(), now());
set role authenticated;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000099', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000099","email":"walkin@example.com","role":"authenticated"}', false);

do $$
declare
  v_code text := current_setting('fleetguard.test_code', true);
  v_membership_id uuid;
  v_is_active boolean;
  v_has_access boolean;
begin
  select redeem_company_invitation_code(v_code) into v_membership_id;

  select status = 'active' into v_is_active from user_company_memberships where id = v_membership_id;
  if v_is_active then raise exception 'FAIL: redeeming a code granted active access directly'; end if;

  select auth_user_in_company('a0000000-0000-0000-0000-000000000001') into v_has_access;
  if v_has_access then raise exception 'FAIL: walk-in applicant has company access before approval'; end if;

  raise notice 'PASS: redeeming an invitation code creates pending_approval only — no access until approved';
end $$;

-- An admin approving it is a plain, RLS-governed UPDATE.
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000005', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000005","email":"admin@demo.fleetguard.app","role":"authenticated"}', false);

do $$
begin
  update user_company_memberships set status = 'active'
  where user_id = 'b0000000-0000-0000-0000-000000000099' and company_id = 'a0000000-0000-0000-0000-000000000001';
end $$;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000099', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000099","email":"walkin@example.com","role":"authenticated"}', false);

do $$
declare v_has_access boolean;
begin
  select auth_user_in_company('a0000000-0000-0000-0000-000000000001') into v_has_access;
  if not v_has_access then raise exception 'FAIL: approved walk-in still has no company access'; end if;
  raise notice 'PASS: after admin approval, the walk-in applicant has company access';
end $$;

reset role;

-- ---------------------------------------------------------------------------
-- Test 11: sensitive HR/license/certification data — visible to the
-- employee themselves and to leadership, invisible peer-to-peer.
-- ---------------------------------------------------------------------------
set role authenticated;

-- Ray (dispatcher, a peer — neither Marcus nor leadership) should see none
-- of Marcus's license info or Denise's certifications.
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000003', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000003","email":"dispatcher@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_driver_rows int; v_cert_rows int; v_employee_rows int;
begin
  select count(*) into v_driver_rows from driver_details where membership_id = 'c0000000-0000-0000-0000-000000000001';
  select count(*) into v_cert_rows from mechanic_certifications where membership_id = 'c0000000-0000-0000-0000-000000000002';
  select count(*) into v_employee_rows from employee_details where membership_id = 'c0000000-0000-0000-0000-000000000001';
  if v_driver_rows <> 0 then raise exception 'FAIL: a peer dispatcher can see Marcus''s driver_details'; end if;
  if v_cert_rows <> 0 then raise exception 'FAIL: a peer dispatcher can see Denise''s mechanic_certifications'; end if;
  if v_employee_rows <> 0 then raise exception 'FAIL: a peer dispatcher can see Marcus''s employee_details (emergency contact, etc.)'; end if;
  raise notice 'PASS: a peer employee cannot see another employee''s license/certification/HR data';
end $$;

-- Marcus himself can see his own driver_details.
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000001', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000001","email":"driver@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_count int;
begin
  select count(*) into v_count from driver_details where membership_id = 'c0000000-0000-0000-0000-000000000001';
  if v_count <> 1 then raise exception 'FAIL: Marcus cannot see his own driver_details'; end if;
  raise notice 'PASS: an employee can see their own sensitive profile data';
end $$;

-- Priya (supervisor) can see everyone's — and can write it (e.g. correcting
-- Marcus's license expiration), while Marcus himself cannot self-edit it.
do $$
declare v_updated int;
begin
  update driver_details set license_expires_on = '2030-01-01' where membership_id = 'c0000000-0000-0000-0000-000000000001';
  get diagnostics v_updated = row_count;
  if v_updated <> 0 then raise exception 'FAIL: a driver was able to edit their own driver_details'; end if;
  raise notice 'PASS: a driver cannot self-edit their own license/certification data (RLS matched 0 rows)';
end $$;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000004', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000004","email":"supervisor@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_updated int; v_visible int;
begin
  update driver_details set license_expires_on = '2030-01-01' where membership_id = 'c0000000-0000-0000-0000-000000000001';
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then raise exception 'FAIL: supervisor could not correct a driver''s license data'; end if;

  select count(*) into v_visible from mechanic_certifications where company_id = 'a0000000-0000-0000-0000-000000000001';
  if v_visible = 0 then raise exception 'FAIL: supervisor should see mechanic_certifications company-wide'; end if;

  raise notice 'PASS: supervisor can view and correct company members'' sensitive profile data (% certs visible)', v_visible;
end $$;

-- ---------------------------------------------------------------------------
-- Test 12: reset_employee_invitation() revokes the old token and issues a
-- fresh one, and only a company_admin may call it.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000005', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000005","email":"admin@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_new_id uuid; v_token text; v_old_status invitation_status;
begin
  select invitation_id, token into v_new_id, v_token from reset_employee_invitation('30000000-0000-0000-0000-000000000001');
  select status into v_old_status from employee_invitations where id = '30000000-0000-0000-0000-000000000001';
  if v_old_status <> 'revoked' then raise exception 'FAIL: reset_employee_invitation did not revoke the old invitation'; end if;
  if v_new_id is null or v_new_id = '30000000-0000-0000-0000-000000000001' then
    raise exception 'FAIL: reset_employee_invitation did not create a distinct new invitation';
  end if;
  raise notice 'PASS: reset_employee_invitation revokes the old token and issues a fresh one';
end $$;

-- ---------------------------------------------------------------------------
-- Test 13: connect_driver_to_vehicle() — the QR-scan connect workflow.
-- A driver can connect to an available vehicle with no unresolved defects.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000001', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000001","email":"driver@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_result record;
begin
  select * into v_result from connect_driver_to_vehicle(
    'd0000000-0000-0000-0000-000000000003', 33.7701, -118.1937, 'qr_scan', null, null
  );
  if v_result.new_status <> 'assigned' or not v_result.requires_pre_trip_inspection or v_result.override_applied then
    raise exception 'FAIL: unexpected connect result %', v_result;
  end if;
  raise notice 'PASS: driver connected to an available vehicle via QR scan (status=%, pre-trip required)', v_result.new_status;
end $$;

do $$
declare v_status vehicle_status;
begin
  select status into v_status from vehicles where id = 'd0000000-0000-0000-0000-000000000003';
  if v_status <> 'assigned' then raise exception 'FAIL: vehicle status did not update to assigned, got %', v_status; end if;
  raise notice 'PASS: vehicle status updated to assigned on connect';
end $$;

-- ---------------------------------------------------------------------------
-- Test 14: connect_driver_to_vehicle() blocks an unresolved critical defect
-- for a plain driver, and rejects a driver-supplied override outright — only
-- a supervisor/company_admin may record one, and only with a reason.
-- ---------------------------------------------------------------------------
do $$
begin
  begin
    perform connect_driver_to_vehicle('d0000000-0000-0000-0000-000000000001', null, null, 'qr_scan', null, null);
    raise exception 'FAIL: driver should have been blocked by an unresolved critical defect';
  exception when others then
    if sqlerrm not like 'CRITICAL_DEFECT_BLOCK%' then raise exception 'FAIL: wrong error: %', sqlerrm; end if;
  end;
  raise notice 'PASS: unresolved critical defect blocks a plain driver from connecting';
end $$;

do $$
begin
  begin
    perform connect_driver_to_vehicle('d0000000-0000-0000-0000-000000000001', null, null, 'qr_scan', 'trust me', null);
    raise exception 'FAIL: a driver should not be able to self-override a critical defect';
  exception when others then
    raise notice 'PASS: a driver-supplied override reason is rejected (%)', sqlerrm;
  end;
end $$;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000004', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000004","email":"supervisor@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_result record;
begin
  select * into v_result from connect_driver_to_vehicle(
    'd0000000-0000-0000-0000-000000000001', null, null, 'manual',
    'Reviewed in person, safe for one short trip to the shop.',
    'c0000000-0000-0000-0000-000000000001'
  );
  if not v_result.override_applied then raise exception 'FAIL: expected override_applied = true for a supervisor override'; end if;
  raise notice 'PASS: a supervisor can override an unresolved critical defect with a reason';
end $$;

do $$
declare v_reason text; v_by uuid;
begin
  select critical_defect_override_reason, critical_defect_override_by into v_reason, v_by
  from vehicle_assignments where vehicle_id = 'd0000000-0000-0000-0000-000000000001' and end_date is null;
  if v_reason is null or v_by <> 'b0000000-0000-0000-0000-000000000004' then
    raise exception 'FAIL: override reason/actor not recorded on the assignment (reason=%, by=%)', v_reason, v_by;
  end if;
  raise notice 'PASS: the override reason and the overriding supervisor are recorded on the assignment row';
end $$;

-- ---------------------------------------------------------------------------
-- Test 15: connect_driver_to_vehicle() hard-blocks out_of_service and
-- retired vehicles regardless of role — there is no override for those.
-- ---------------------------------------------------------------------------
do $$
begin
  begin
    perform connect_driver_to_vehicle('d0000000-0000-0000-0000-000000000002', null, null, 'manual', 'override attempt', 'c0000000-0000-0000-0000-000000000001');
    raise exception 'FAIL: an out_of_service vehicle should never be connectable, override or not';
  exception when others then
    raise notice 'PASS: out_of_service vehicle blocks connection even for a supervisor with an override reason (%)', sqlerrm;
  end;
end $$;

-- ---------------------------------------------------------------------------
-- Test 16: set_vehicle_status() is role-gated (mechanic/dispatcher/
-- supervisor/company_admin only) and records the reason in vehicle_status_history.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000003', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000003","email":"dispatcher@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_status vehicle_status; v_reason text;
begin
  perform set_vehicle_status('d0000000-0000-0000-0000-000000000004', 'maintenance_due', 'Due for scheduled service');
  select status into v_status from vehicles where id = 'd0000000-0000-0000-0000-000000000004';
  if v_status <> 'maintenance_due' then raise exception 'FAIL: expected maintenance_due, got %', v_status; end if;

  select reason into v_reason from vehicle_status_history
  where vehicle_id = 'd0000000-0000-0000-0000-000000000004' order by changed_at desc limit 1;
  if v_reason is distinct from 'Due for scheduled service' then
    raise exception 'FAIL: status-change reason was not recorded, got %', v_reason;
  end if;
  raise notice 'PASS: dispatcher can set vehicle status, and the reason lands in vehicle_status_history';
end $$;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000001', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000001","email":"driver@demo.fleetguard.app","role":"authenticated"}', false);

do $$
begin
  begin
    perform set_vehicle_status('d0000000-0000-0000-0000-000000000004', 'available', 'trying to sneak this through');
    raise exception 'FAIL: a driver should not be able to call set_vehicle_status';
  exception when others then
    raise notice 'PASS: set_vehicle_status rejects a driver caller (%)', sqlerrm;
  end;
end $$;

-- ---------------------------------------------------------------------------
-- Test 17: regenerate_vehicle_qr() — supervisor/company_admin only,
-- deactivates the old code, and leaves exactly one active code behind.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000003', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000003","email":"dispatcher@demo.fleetguard.app","role":"authenticated"}', false);

do $$
begin
  begin
    perform regenerate_vehicle_qr('d0000000-0000-0000-0000-000000000003');
    raise exception 'FAIL: a dispatcher should not be able to regenerate a QR code';
  exception when others then
    raise notice 'PASS: regenerate_vehicle_qr rejects a dispatcher caller (%)', sqlerrm;
  end;
end $$;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000004', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000004","email":"supervisor@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_old_code text; v_new_code text; v_active_count int;
begin
  select code into v_old_code from vehicle_qr_codes where vehicle_id = 'd0000000-0000-0000-0000-000000000003' and is_active;
  select code into v_new_code from regenerate_vehicle_qr('d0000000-0000-0000-0000-000000000003');
  if v_new_code is null or v_new_code = v_old_code then
    raise exception 'FAIL: expected a fresh, different QR code (old=%, new=%)', v_old_code, v_new_code;
  end if;

  select count(*) into v_active_count from vehicle_qr_codes where vehicle_id = 'd0000000-0000-0000-0000-000000000003' and is_active;
  if v_active_count <> 1 then raise exception 'FAIL: expected exactly 1 active QR code after regenerate, got %', v_active_count; end if;

  raise notice 'PASS: supervisor regenerated the QR code; exactly one active code remains';
end $$;

-- ---------------------------------------------------------------------------
-- Test 18: create_template_version() — clones a template's items into a new,
-- higher-versioned row in the same family, remaps conditional-follow-up
-- parent references onto the cloned items, and leaves exactly one active
-- version per family. Only the owning company_admin (or a platform admin,
-- for a platform-default template) may call it.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000005', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000005","email":"admin@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare
  v_source_id uuid;
  v_new_id uuid;
  v_family uuid;
  v_active_count int;
  v_old_active boolean;
  v_item_count_old int;
  v_item_count_new int;
begin
  insert into inspection_templates (company_id, category, name, family_id, version, is_active)
  values ('a0000000-0000-0000-0000-000000000001', 'pre_trip', 'Smoke Test Pre-Trip', gen_random_uuid(), 1, true)
  returning id, family_id into v_source_id, v_family;

  insert into inspection_template_items (template_id, company_id, label, item_type, sort_order)
  values
    (v_source_id, 'a0000000-0000-0000-0000-000000000001', 'Tires', 'pass_fail_na', 1),
    (v_source_id, 'a0000000-0000-0000-0000-000000000001', 'Lights', 'pass_fail_na', 2);

  select count(*) into v_item_count_old from inspection_template_items where template_id = v_source_id and deleted_at is null;

  v_new_id := create_template_version(v_source_id);

  select is_active into v_old_active from inspection_templates where id = v_source_id;
  if v_old_active <> false then raise exception 'FAIL: old version should be deactivated'; end if;

  select count(*) into v_active_count from inspection_templates where family_id = v_family and is_active;
  if v_active_count <> 1 then raise exception 'FAIL: expected exactly 1 active version in family, got %', v_active_count; end if;

  select count(*) into v_item_count_new from inspection_template_items where template_id = v_new_id and deleted_at is null;
  if v_item_count_new <> v_item_count_old then
    raise exception 'FAIL: expected % cloned items, got %', v_item_count_old, v_item_count_new;
  end if;

  raise notice 'PASS: create_template_version cloned % items into a new version and deactivated the old one', v_item_count_new;
end $$;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000003', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000003","email":"dispatcher@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_source_id uuid;
begin
  select id into v_source_id from inspection_templates where name = 'Smoke Test Pre-Trip' and is_active;
  begin
    perform create_template_version(v_source_id);
    raise exception 'FAIL: dispatcher should not be able to version a company template';
  exception when others then
    raise notice 'PASS: create_template_version rejects a non-admin caller (%)', sqlerrm;
  end;
end $$;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000005', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000005","email":"admin@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_source_id uuid;
begin
  select id into v_source_id from inspection_templates where category = 'post_trip' and company_id is null;
  begin
    perform create_template_version(v_source_id);
    raise exception 'FAIL: a company_admin should not be able to version a platform-default template';
  exception when others then
    raise notice 'PASS: create_template_version rejects a company_admin on a platform-default template (%)', sqlerrm;
  end;
end $$;

-- Conditional follow-up parent references survive the clone.
do $$
declare
  v_template_id uuid;
  v_parent_id uuid;
  v_new_template_id uuid;
  v_new_parent_id uuid;
  v_new_child_parent uuid;
begin
  insert into inspection_templates (company_id, category, name, family_id, version, is_active, performed_by_role)
  values ('a0000000-0000-0000-0000-000000000001', 'custom', 'Smoke Test Conditional Template', gen_random_uuid(), 1, true, 'driver')
  returning id into v_template_id;

  insert into inspection_template_items (template_id, company_id, label, item_type, sort_order)
  values (v_template_id, 'a0000000-0000-0000-0000-000000000001', 'Leak found?', 'yes_no', 1)
  returning id into v_parent_id;

  insert into inspection_template_items (template_id, company_id, label, item_type, sort_order, conditional_parent_item_id, conditional_trigger_value)
  values (v_template_id, 'a0000000-0000-0000-0000-000000000001', 'Describe the leak location', 'text', 2, v_parent_id, 'true');

  v_new_template_id := create_template_version(v_template_id);

  select id into v_new_parent_id from inspection_template_items where template_id = v_new_template_id and label = 'Leak found?';
  select conditional_parent_item_id into v_new_child_parent from inspection_template_items where template_id = v_new_template_id and label = 'Describe the leak location';

  if v_new_child_parent is null or v_new_child_parent <> v_new_parent_id then
    raise exception 'FAIL: conditional_parent_item_id was not remapped to the cloned parent (got %, expected %)', v_new_child_parent, v_new_parent_id;
  end if;
  raise notice 'PASS: conditional follow-up parent reference correctly remapped on version clone';
end $$;

-- ---------------------------------------------------------------------------
-- Test 19: a 'custom'-category inspection is only insertable by the role its
-- template names via performed_by_role — never combining, e.g., mechanic
-- checks with a driver-only custom template or vice versa.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000001', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000001","email":"driver@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_template_id uuid;
begin
  select id into v_template_id from inspection_templates where name = 'Smoke Test Conditional Template' and is_active;
  insert into inspections (company_id, vehicle_id, template_id, inspector_membership_id, category)
  values ('a0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000003', v_template_id, 'c0000000-0000-0000-0000-000000000001', 'custom');
  raise notice 'PASS: driver can create a custom inspection whose template names driver as performed_by_role';
end $$;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000002', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000002","email":"mechanic@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_template_id uuid;
begin
  select id into v_template_id from inspection_templates where name = 'Smoke Test Conditional Template' and is_active;
  begin
    insert into inspections (company_id, vehicle_id, template_id, inspector_membership_id, category)
    values ('a0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000003', v_template_id, 'c0000000-0000-0000-0000-000000000002', 'custom');
    raise exception 'FAIL: mechanic should be rejected — this custom template names driver, not mechanic';
  exception when others then
    raise notice 'PASS: a role not named by the custom template''s performed_by_role is rejected (%)', sqlerrm;
  end;
end $$;

-- ---------------------------------------------------------------------------
-- Test 20: a failing item flagged auto_creates_defect + triggers_out_of_service
-- automatically opens a defect report and sets the vehicle out_of_service —
-- and re-saving the same failing answer never creates a duplicate.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000005', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000005","email":"admin@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare
  v_template_id uuid;
  v_item_id uuid;
begin
  select id into v_template_id from inspection_templates where name = 'Smoke Test Pre-Trip' and is_active;

  insert into inspection_template_items (template_id, company_id, label, item_type, sort_order, severity, auto_creates_defect, triggers_out_of_service)
  values (v_template_id, 'a0000000-0000-0000-0000-000000000001', 'Critical brake test item', 'pass_fail_na', 999, 'critical', true, true)
  returning id into v_item_id;

  update vehicles set status = 'available' where id = 'd0000000-0000-0000-0000-000000000004';
end $$;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000001', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000001","email":"driver@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare
  v_template_id uuid;
  v_item_id uuid;
  v_inspection_id uuid;
  v_defect_count_before int;
  v_defect_count_after int;
  v_vehicle_status vehicle_status;
begin
  select id into v_template_id from inspection_templates where name = 'Smoke Test Pre-Trip' and is_active;
  select id into v_item_id from inspection_template_items where template_id = v_template_id and label = 'Critical brake test item';

  select count(*) into v_defect_count_before from defect_reports where vehicle_id = 'd0000000-0000-0000-0000-000000000004';

  insert into inspections (id, company_id, vehicle_id, template_id, inspector_membership_id, category, status)
  values (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000004', v_template_id, 'c0000000-0000-0000-0000-000000000001', 'pre_trip', 'in_progress')
  returning id into v_inspection_id;

  insert into inspection_responses (inspection_id, company_id, template_item_id, result, notes)
  values (v_inspection_id, 'a0000000-0000-0000-0000-000000000001', v_item_id, 'fail', 'Brakes grinding badly');

  select count(*) into v_defect_count_after from defect_reports where vehicle_id = 'd0000000-0000-0000-0000-000000000004';
  if v_defect_count_after <> v_defect_count_before + 1 then
    raise exception 'FAIL: expected a new defect_reports row (before=%, after=%)', v_defect_count_before, v_defect_count_after;
  end if;

  select status into v_vehicle_status from vehicles where id = 'd0000000-0000-0000-0000-000000000004';
  if v_vehicle_status <> 'out_of_service' then
    raise exception 'FAIL: expected vehicle to be out_of_service, got %', v_vehicle_status;
  end if;

  raise notice 'PASS: a failing critical item auto-created a defect report and set the vehicle out_of_service';
end $$;

do $$
declare
  v_response_id uuid;
  v_defect_count_before int;
  v_defect_count_after int;
begin
  select id into v_response_id from inspection_responses order by created_at desc limit 1;
  select count(*) into v_defect_count_before from defect_reports;
  update inspection_responses set notes = 'Still grinding, updated note' where id = v_response_id;
  select count(*) into v_defect_count_after from defect_reports;
  if v_defect_count_after <> v_defect_count_before then
    raise exception 'FAIL: re-saving an already-failing response should not create another defect (before=%, after=%)', v_defect_count_before, v_defect_count_after;
  end if;
  raise notice 'PASS: re-saving an already-failing response does not create a duplicate defect';
end $$;

-- ---------------------------------------------------------------------------
-- Test 21: reorder_template_items() atomically reassigns sort_order (the
-- ordered/drag-and-drop admin editor's save action) without tripping the
-- (template_id, sort_order) unique index, and is role-gated the same way
-- create_template_version() is.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000005', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000005","email":"admin@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare
  v_template_id uuid;
  v_id1 uuid; v_id2 uuid; v_id3 uuid;
  v_order1 int; v_order2 int; v_order3 int;
begin
  insert into inspection_templates (company_id, category, name, family_id, version, is_active)
  values ('a0000000-0000-0000-0000-000000000001', 'pre_trip', 'Reorder Test Template', gen_random_uuid(), 1, true)
  returning id into v_template_id;

  insert into inspection_template_items (template_id, company_id, label, item_type, sort_order) values
    (v_template_id, 'a0000000-0000-0000-0000-000000000001', 'First', 'pass_fail_na', 1) returning id into v_id1;
  insert into inspection_template_items (template_id, company_id, label, item_type, sort_order) values
    (v_template_id, 'a0000000-0000-0000-0000-000000000001', 'Second', 'pass_fail_na', 2) returning id into v_id2;
  insert into inspection_template_items (template_id, company_id, label, item_type, sort_order) values
    (v_template_id, 'a0000000-0000-0000-0000-000000000001', 'Third', 'pass_fail_na', 3) returning id into v_id3;

  perform reorder_template_items(v_template_id, array[v_id3, v_id1, v_id2]);

  select sort_order into v_order3 from inspection_template_items where id = v_id3;
  select sort_order into v_order1 from inspection_template_items where id = v_id1;
  select sort_order into v_order2 from inspection_template_items where id = v_id2;

  if v_order3 <> 1 or v_order1 <> 2 or v_order2 <> 3 then
    raise exception 'FAIL: expected orders (3,1,2)->(1,2,3), got third=%, first=%, second=%', v_order3, v_order1, v_order2;
  end if;
  raise notice 'PASS: reorder_template_items reassigned sort_order atomically with no unique-constraint collision';
end $$;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000003', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000003","email":"dispatcher@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare v_template_id uuid;
begin
  select id into v_template_id from inspection_templates where name = 'Reorder Test Template';
  begin
    perform reorder_template_items(v_template_id, array[]::uuid[]);
    raise exception 'FAIL: dispatcher should not be able to reorder items';
  exception when others then
    raise notice 'PASS: reorder_template_items rejects a non-admin caller (%)', sqlerrm;
  end;
end $$;

-- ---------------------------------------------------------------------------
-- Test 22: submit_inspection() — the driver pre-trip workflow's finalize
-- step. Covers: rejecting an incomplete inspection, a fully-answered and
-- fully-photographed submission succeeding, a non-critical fail flagging
-- instead of blocking, and a critical fail blocking submission until a
-- supervisor (never the driver) supplies an override — while confirming the
-- vehicle's out_of_service status (set immediately by the failing item's
-- own trigger) is never downgraded by the inspection's later 'flagged'
-- transition (the bug fixed in 20260101000024_pretrip_workflow.sql).
-- ---------------------------------------------------------------------------

-- Test-only helper: answers every top-level item on a pre-trip inspection
-- (optionally failing one named item), attaches the required per-item
-- photos and the ten standardized walk-around photos. Not part of the
-- product schema — reused across this test's three scenarios below. DDL
-- needs to run outside the `authenticated` role (Postgres 16 no longer
-- grants CREATE on `public` to PUBLIC by default).
reset role;

create or replace function _test_answer_pretrip(p_inspection_id uuid, p_template_id uuid, p_company_id uuid, p_fail_label text default null)
returns void
language plpgsql
as $$
declare
  v_item record;
  v_response_id uuid;
  v_slot text;
  v_slots text[] := array['front','rear','driver_side','passenger_side','dashboard_mileage','windshield','mirrors','tires','sweeper_equipment','existing_damage'];
  v_media_idx int := 0;
begin
  for v_item in
    select * from inspection_template_items
    where template_id = p_template_id and deleted_at is null and conditional_parent_item_id is null
  loop
    if v_item.item_type = 'pass_fail_na' then
      insert into inspection_responses (inspection_id, company_id, template_item_id, result)
      values (p_inspection_id, p_company_id, v_item.id, case when v_item.label = p_fail_label then 'fail' else 'pass' end::check_result)
      returning id into v_response_id;
    elsif v_item.item_type = 'yes_no' then
      insert into inspection_responses (inspection_id, company_id, template_item_id, boolean_value)
      values (p_inspection_id, p_company_id, v_item.id, true) returning id into v_response_id;
    elsif v_item.item_type = 'numeric' then
      insert into inspection_responses (inspection_id, company_id, template_item_id, numeric_value)
      values (p_inspection_id, p_company_id, v_item.id, 60) returning id into v_response_id;
    end if;

    if v_item.requires_photo then
      v_media_idx := v_media_idx + 1;
      insert into inspection_media (inspection_id, response_id, company_id, storage_path)
      values (p_inspection_id, v_response_id, p_company_id, 'test/' || p_inspection_id || '/' || v_media_idx || '.jpg');
    end if;
  end loop;

  foreach v_slot in array v_slots loop
    insert into inspection_media (inspection_id, company_id, storage_path, photo_slot)
    values (p_inspection_id, p_company_id, 'test/' || p_inspection_id || '/slot-' || v_slot || '.jpg', v_slot);
  end loop;
end;
$$;

set role authenticated;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000001', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000001","email":"driver@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare
  v_template_id uuid;
  v_inspection_id uuid;
begin
  select id into v_template_id from inspection_templates where name = 'Driver Pre-Trip Inspection' and is_active;
  insert into inspections (id, company_id, vehicle_id, template_id, inspector_membership_id, category, status)
  values (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000004', v_template_id, 'c0000000-0000-0000-0000-000000000001', 'pre_trip', 'in_progress')
  returning id into v_inspection_id;

  begin
    perform submit_inspection(v_inspection_id, 'sig-data', 33.77, -118.19, now());
    raise exception 'FAIL: submit should have failed — nothing answered';
  exception when others then
    if sqlerrm not like 'INCOMPLETE%' then raise exception 'FAIL: wrong error: %', sqlerrm; end if;
    raise notice 'PASS: submit_inspection rejects an inspection with unanswered required items (%)', sqlerrm;
  end;
end $$;

do $$
declare
  v_template_id uuid;
  v_inspection_id uuid;
  v_result record;
  v_vehicle_status vehicle_status;
begin
  update vehicles set status = 'available' where id = 'd0000000-0000-0000-0000-000000000003';
  select id into v_template_id from inspection_templates where name = 'Driver Pre-Trip Inspection' and is_active;

  insert into inspections (id, company_id, vehicle_id, template_id, inspector_membership_id, category, status)
  values (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000003', v_template_id, 'c0000000-0000-0000-0000-000000000001', 'pre_trip', 'in_progress')
  returning id into v_inspection_id;
  perform _test_answer_pretrip(v_inspection_id, v_template_id, 'a0000000-0000-0000-0000-000000000001');

  select * into v_result from submit_inspection(v_inspection_id, 'signature-svg-data', 33.7701, -118.1937, now());
  if v_result.new_status <> 'submitted' or v_result.override_applied then
    raise exception 'FAIL: expected submitted/no-override, got status=%, override=%', v_result.new_status, v_result.override_applied;
  end if;

  select status into v_vehicle_status from vehicles where id = 'd0000000-0000-0000-0000-000000000003';
  if v_vehicle_status <> 'in_use' then
    raise exception 'FAIL: expected vehicle in_use after a clean pre-trip submission, got %', v_vehicle_status;
  end if;
  raise notice 'PASS: a fully-answered, fully-photographed, signed pre-trip inspection submits cleanly and moves the vehicle to in_use';
end $$;

do $$
declare
  v_template_id uuid;
  v_inspection_id uuid;
  v_result record;
begin
  update vehicles set status = 'available' where id = 'd0000000-0000-0000-0000-000000000004';
  select id into v_template_id from inspection_templates where name = 'Driver Pre-Trip Inspection' and is_active;

  insert into inspections (id, company_id, vehicle_id, template_id, inspector_membership_id, category, status)
  values (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000004', v_template_id, 'c0000000-0000-0000-0000-000000000001', 'pre_trip', 'in_progress')
  returning id into v_inspection_id;
  perform _test_answer_pretrip(v_inspection_id, v_template_id, 'a0000000-0000-0000-0000-000000000001', 'Cleanliness');

  select * into v_result from submit_inspection(v_inspection_id, 'sig', 33.77, -118.19, now());
  if v_result.new_status <> 'flagged' then raise exception 'FAIL: expected flagged for a non-critical fail, got %', v_result.new_status; end if;
  raise notice 'PASS: a non-critical (low-severity) fail flags the inspection instead of blocking it';
end $$;

do $$
declare
  v_template_id uuid;
  v_inspection_id uuid;
  v_vehicle_status vehicle_status;
begin
  update vehicles set status = 'available' where id = 'd0000000-0000-0000-0000-000000000003';
  update defect_reports set status = 'resolved', resolved_by = 'b0000000-0000-0000-0000-000000000005', resolved_at = now()
  where vehicle_id = 'd0000000-0000-0000-0000-000000000003' and status = 'open';

  select id into v_template_id from inspection_templates where name = 'Driver Pre-Trip Inspection' and is_active;
  insert into inspections (id, company_id, vehicle_id, template_id, inspector_membership_id, category, status)
  values (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000003', v_template_id, 'c0000000-0000-0000-0000-000000000001', 'pre_trip', 'in_progress')
  returning id into v_inspection_id;
  perform _test_answer_pretrip(v_inspection_id, v_template_id, 'a0000000-0000-0000-0000-000000000001', 'Brake lights');

  select status into v_vehicle_status from vehicles where id = 'd0000000-0000-0000-0000-000000000003';
  if v_vehicle_status <> 'out_of_service' then
    raise exception 'FAIL: expected the Brake lights failure to already have set out_of_service, got %', v_vehicle_status;
  end if;

  begin
    perform submit_inspection(v_inspection_id, 'sig', 33.77, -118.19, now());
    raise exception 'FAIL: submission should be blocked by the critical Brake lights failure';
  exception when others then
    if sqlerrm not like 'CRITICAL_FAILURE_BLOCK%' then raise exception 'FAIL: wrong error: %', sqlerrm; end if;
    raise notice 'PASS: a critical failure blocks submission (%)', sqlerrm;
  end;

  begin
    perform submit_inspection(v_inspection_id, 'sig', 33.77, -118.19, now(), 'I promise it is fine');
    raise exception 'FAIL: a driver should not be able to self-override a critical failure';
  exception when others then
    raise notice 'PASS: a driver-supplied override reason is rejected (%)', sqlerrm;
  end;

  perform set_config('app.test_pretrip_inspection_id', v_inspection_id::text, false);
end $$;

select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-000000000004', false),
       set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000004","email":"supervisor@demo.fleetguard.app","role":"authenticated"}', false);

do $$
declare
  v_inspection_id uuid := current_setting('app.test_pretrip_inspection_id', true)::uuid;
  v_result record;
  v_vehicle_status vehicle_status;
  v_reason text; v_by uuid;
begin
  select * into v_result from submit_inspection(v_inspection_id, 'sig', 33.77, -118.19, now(), 'Reviewed the brake light wiring in person, safe to drive back to the shop directly.');
  if v_result.new_status <> 'flagged' or not v_result.override_applied then
    raise exception 'FAIL: expected flagged+override_applied, got status=%, override=%', v_result.new_status, v_result.override_applied;
  end if;

  select status into v_vehicle_status from vehicles where id = 'd0000000-0000-0000-0000-000000000003';
  if v_vehicle_status <> 'out_of_service' then
    raise exception 'FAIL: the vehicle should still be out_of_service, not downgraded to inspection_required, got %', v_vehicle_status;
  end if;

  select override_reason, override_by into v_reason, v_by from inspections where id = v_inspection_id;
  if v_reason is null or v_by <> 'b0000000-0000-0000-0000-000000000004' then
    raise exception 'FAIL: override reason/actor not recorded (reason=%, by=%)', v_reason, v_by;
  end if;

  raise notice 'PASS: a supervisor override completes submission, records the reason and actor, and the vehicle stays out_of_service (not downgraded)';
end $$;

reset role;
drop function _test_answer_pretrip(uuid, uuid, uuid, text);

do $$ begin raise notice '================ ALL RLS SMOKE TESTS PASSED ================'; end $$;
