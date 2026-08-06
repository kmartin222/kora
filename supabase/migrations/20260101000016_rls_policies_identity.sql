-- Row Level Security, part 1: identity & company-membership tables.
-- See docs/RLS_MODEL.md for the full narrative explanation of this design.
--
-- Pattern used throughout both RLS migrations:
--   1. `grant select/insert/update on <table> to authenticated;` — Postgres
--      privilege grants and RLS policies are independent layers; a role
--      needs both a grant AND a matching policy to do anything.
--   2. `alter table <table> enable row level security;`
--   3. One or more `create policy` statements. No DELETE grant/policy is
--      given to `authenticated` on almost any table — lifecycle is soft
--      delete (deleted_at/archived_at) via UPDATE, which is auditable;
--      audit_logs and the vehicle_*_history tables aren't even soft-
--      deletable.
-- `anon` is never granted anything beyond EXECUTE on a couple of read-only
-- helper functions — there is no "browse without an account" surface.

grant usage on schema public to authenticated, anon;

-- Two more helper functions used only by RLS policies (kept here rather
-- than 20260101000007 since they exist purely to support policies below).

create or replace function auth_user_has_any_membership(target_company_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from user_company_memberships
    where user_id = auth.uid() and company_id = target_company_id and deleted_at is null
  ) or is_platform_super_admin();
$$;

create or replace function auth_shares_company_with(target_user_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1
    from user_company_memberships m1
    join user_company_memberships m2 on m2.company_id = m1.company_id
    where m1.user_id = auth.uid() and m1.status = 'active' and m1.deleted_at is null
      and m2.user_id = target_user_id and m2.status = 'active' and m2.deleted_at is null
  ) or is_platform_super_admin();
$$;

grant execute on function auth_user_has_any_membership(uuid) to authenticated, anon;
grant execute on function auth_shares_company_with(uuid) to authenticated, anon;

-- Auto-stamp approved_by/approved_at, suspended_by/suspended_at,
-- terminated_by/terminated_at from the acting user on the transition that
-- triggers each — the client never supplies these directly, so they can't
-- be spoofed by whoever happens to have UPDATE access to the row.
create or replace function stamp_membership_transition()
returns trigger
language plpgsql
as $$
begin
  if NEW.status = 'active' and OLD.status is distinct from NEW.status then
    NEW.approved_by := coalesce(NEW.approved_by, auth.uid());
    NEW.approved_at := coalesce(NEW.approved_at, now());
  end if;
  if NEW.status = 'suspended' and OLD.status is distinct from NEW.status then
    NEW.suspended_by := auth.uid();
    NEW.suspended_at := now();
  end if;
  if NEW.status = 'terminated' and OLD.status is distinct from NEW.status then
    NEW.terminated_by := auth.uid();
    NEW.terminated_at := now();
  end if;
  return NEW;
end;
$$;

create trigger trg_membership_transition before update on user_company_memberships
  for each row execute function stamp_membership_transition();

-- companies -----------------------------------------------------------------

grant select, update on companies to authenticated;

alter table companies enable row level security;

create policy companies_select on companies
  for select to authenticated
  using (auth_user_has_any_membership(id));

create policy companies_update on companies
  for update to authenticated
  using (auth_user_has_role(id, array['company_admin']::user_role_code[]))
  with check (auth_user_has_role(id, array['company_admin']::user_role_code[]));

-- No INSERT policy for `authenticated`: provisioning a new company is a
-- platform-controlled bootstrap action in v1 (done via the service role /
-- direct migration-owner access, e.g. the seed script), not a self-serve
-- client action. See docs/RLS_MODEL.md.

-- company_locations -----------------------------------------------------

grant select, insert, update on company_locations to authenticated;

alter table company_locations enable row level security;

create policy company_locations_select on company_locations
  for select to authenticated
  using (auth_user_in_company(company_id));

create policy company_locations_write on company_locations
  for insert to authenticated
  with check (auth_user_has_role(company_id, array['company_admin']::user_role_code[]));

create policy company_locations_update on company_locations
  for update to authenticated
  using (auth_user_has_role(company_id, array['company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['company_admin']::user_role_code[]));

-- user_profiles -----------------------------------------------------------

grant select, update on user_profiles to authenticated;

alter table user_profiles enable row level security;

create policy user_profiles_select on user_profiles
  for select to authenticated
  using (id = auth.uid() or auth_shares_company_with(id) or is_platform_super_admin());

create policy user_profiles_update on user_profiles
  for update to authenticated
  using (id = auth.uid() or is_platform_super_admin())
  with check (id = auth.uid() or is_platform_super_admin());

-- No INSERT policy: rows are created exclusively by the handle_new_auth_user
-- trigger on auth.users, which runs as the (RLS-bypassing) trigger owner.

-- user_roles / role_permissions --------------------------------------------

grant select on user_roles to authenticated;
grant select on role_permissions to authenticated;

alter table user_roles enable row level security;
alter table role_permissions enable row level security;

create policy user_roles_select on user_roles for select to authenticated using (true);
create policy role_permissions_select on role_permissions for select to authenticated using (true);

-- No write policies: the role/permission catalog is platform-managed via
-- migrations in v1. A future admin-editable permission matrix would add
-- policies scoped to is_platform_super_admin() here.

-- platform_admins -----------------------------------------------------------

grant select on platform_admins to authenticated;

alter table platform_admins enable row level security;

create policy platform_admins_select on platform_admins
  for select to authenticated
  using (is_platform_super_admin());

-- No INSERT/UPDATE/DELETE policy at all, for any role, ever. Granting or
-- revoking platform super-admin access happens outside the client-facing
-- API surface entirely (direct database access by the platform operator),
-- which is the "designed carefully" part of "designed carefully and
-- audited" — the audit part is the trigger in 20260101000015_triggers.sql.

-- user_company_memberships ---------------------------------------------

grant select, update on user_company_memberships to authenticated;

alter table user_company_memberships enable row level security;

create policy user_company_memberships_select on user_company_memberships
  for select to authenticated
  using (
    user_id = auth.uid()
    or auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[])
  );

create policy user_company_memberships_update on user_company_memberships
  for update to authenticated
  using (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]));

-- No INSERT policy for `authenticated`: every membership is created through
-- invite_employee/accept_employee_invitation/redeem_company_invitation_code
-- (20260101000007_rbac_helpers.sql), which run as the migration owner and so
-- bypass RLS — this is what makes "employees must not be able to freely join
-- a company" a database-enforced fact, not just an unenforced app convention.

-- employee_details / driver_details / mechanic_details -----------------
-- HR-ish data: viewable by the employee themselves and company
-- leadership, editable only by company leadership.

grant select, insert, update on employee_details to authenticated;
grant select, insert, update on driver_details to authenticated;
grant select, insert, update on mechanic_details to authenticated;

alter table employee_details enable row level security;
alter table driver_details enable row level security;
alter table mechanic_details enable row level security;

create policy employee_details_select on employee_details
  for select to authenticated
  using (
    membership_id = auth_current_membership_id(company_id)
    or auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[])
  );
create policy employee_details_write on employee_details
  for insert to authenticated
  with check (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]));
create policy employee_details_update on employee_details
  for update to authenticated
  using (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]));

create policy driver_details_select on driver_details
  for select to authenticated
  using (
    membership_id = auth_current_membership_id(company_id)
    or auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[])
  );
create policy driver_details_write on driver_details
  for insert to authenticated
  with check (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]));
create policy driver_details_update on driver_details
  for update to authenticated
  using (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]));

create policy mechanic_details_select on mechanic_details
  for select to authenticated
  using (
    membership_id = auth_current_membership_id(company_id)
    or auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[])
  );
create policy mechanic_details_write on mechanic_details
  for insert to authenticated
  with check (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]));
create policy mechanic_details_update on mechanic_details
  for update to authenticated
  using (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]));

-- employee_invitations / company_invitation_codes --------------------------

grant select, update on employee_invitations to authenticated;
grant select, insert, update on company_invitation_codes to authenticated;

alter table employee_invitations enable row level security;
alter table company_invitation_codes enable row level security;

create policy employee_invitations_select on employee_invitations
  for select to authenticated
  using (
    lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    or auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[])
  );

create policy employee_invitations_revoke on employee_invitations
  for update to authenticated
  using (auth_user_has_role(company_id, array['company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['company_admin']::user_role_code[]));

-- No INSERT policy: creating an invitation (and its hashed token) goes
-- through invite_employee() only.

create policy company_invitation_codes_select on company_invitation_codes
  for select to authenticated
  using (auth_user_has_role(company_id, array['company_admin']::user_role_code[]));

create policy company_invitation_codes_write on company_invitation_codes
  for insert to authenticated
  with check (auth_user_has_role(company_id, array['company_admin']::user_role_code[]));

create policy company_invitation_codes_update on company_invitation_codes
  for update to authenticated
  using (auth_user_has_role(company_id, array['company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['company_admin']::user_role_code[]));

-- Redemption itself goes through redeem_company_invitation_code(), which is
-- the only path allowed to increment use_count and create the resulting
-- 'pending_approval' membership.
