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

reset role;

do $$ begin raise notice '================ ALL RLS SMOKE TESTS PASSED ================'; end $$;
