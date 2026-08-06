-- Extends the identity/membership schema with the full set of employee
-- onboarding & profile fields, plus the admin actions that operate on them
-- (assign role, change location, reset invitation). Written as an ALTER
-- pass on top of 20260101000005/06 rather than reshaping those files,
-- consistent with normal migration practice once a schema has shipped.

create type shift_type as enum ('day', 'night', 'swing', 'weekend', 'rotating');
create type cdl_status as enum ('none', 'permit', 'licensed');
create type training_status as enum ('not_started', 'in_progress', 'completed');
create type driver_operational_status as enum ('active', 'restricted', 'out_of_service');

-- user_profiles: split full_name into structured parts -------------------
-- Table is empty at this point in a fresh migration run (seed data loads
-- after all migrations), so this is a plain structural change, not a
-- backfill — see docs/RLS_MODEL.md for the migration-ordering convention.

alter table user_profiles drop column full_name;
alter table user_profiles add column first_name text not null default '';
alter table user_profiles add column middle_name text;
alter table user_profiles add column last_name text not null default '';
alter table user_profiles add column preferred_name text;
alter table user_profiles alter column first_name drop default;
alter table user_profiles alter column last_name drop default;
alter table user_profiles add column preferred_language text not null default 'en';
alter table user_profiles add column timezone text not null default 'America/Los_Angeles';
alter table user_profiles add column full_name text
  generated always as (trim(both ' ' from coalesce(first_name, '') || ' ' || coalesce(last_name, ''))) stored;

comment on column user_profiles.full_name is 'Derived, read-only. Edit first_name/last_name instead.';

-- The signup trigger now reads first_name/last_name from user metadata
-- directly (set by invite_employee/admin-create-employee/accept flows),
-- falling back to splitting a legacy "full_name" metadata key or the email
-- local-part if neither is present.
create or replace function handle_new_auth_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_first text;
  v_last text;
begin
  v_first := coalesce(
    nullif(new.raw_user_meta_data ->> 'first_name', ''),
    nullif(split_part(new.raw_user_meta_data ->> 'full_name', ' ', 1), ''),
    split_part(new.email, '@', 1)
  );
  v_last := coalesce(
    nullif(new.raw_user_meta_data ->> 'last_name', ''),
    nullif(split_part(new.raw_user_meta_data ->> 'full_name', ' ', 2), ''),
    ''
  );

  insert into public.user_profiles (id, first_name, middle_name, last_name, preferred_name, email)
  values (
    new.id,
    v_first,
    nullif(new.raw_user_meta_data ->> 'middle_name', ''),
    v_last,
    nullif(new.raw_user_meta_data ->> 'preferred_name', ''),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- employee_details: shift, supervisor, emergency contact relationship ------

alter table employee_details add column shift shift_type;
alter table employee_details add column supervisor_membership_id uuid references user_company_memberships(id);
alter table employee_details add column emergency_contact_relationship text;

alter table employee_details add constraint employee_details_no_self_supervision
  check (supervisor_membership_id is null or supervisor_membership_id <> membership_id);

create index employee_details_supervisor_membership_id_idx
  on employee_details (supervisor_membership_id) where supervisor_membership_id is not null;

-- driver_details: CDL, approved vehicle types, training, operational status

alter table driver_details add column cdl_status cdl_status not null default 'none';
alter table driver_details add column cdl_class text;
alter table driver_details add column cdl_endorsements text[] not null default '{}';
alter table driver_details add column approved_vehicle_types vehicle_type[] not null default '{}';
alter table driver_details add column training_status training_status not null default 'not_started';
alter table driver_details add column training_completed_at date;
alter table driver_details add column driver_status driver_operational_status not null default 'active';

alter table driver_details add constraint driver_details_cdl_class_requires_status
  check (cdl_class is null or cdl_status = 'licensed');

-- mechanic_details: badge id, expertise, on-call, schedule, service vehicle
-- `certifications`/`specialty` are superseded by mechanic_certifications
-- (per-certification expiry tracking) and areas_of_expertise below.

alter table mechanic_details drop column certifications;
alter table mechanic_details drop column specialty;
alter table mechanic_details add column mechanic_employee_id text;
alter table mechanic_details add column areas_of_expertise text[] not null default '{}';
alter table mechanic_details add column on_call boolean not null default false;
alter table mechanic_details add column normal_work_schedule text;
alter table mechanic_details add column assigned_service_vehicle_id uuid references vehicles(id);

create unique index mechanic_details_company_mechanic_id_key
  on mechanic_details (company_id, mechanic_employee_id) where mechanic_employee_id is not null and deleted_at is null;
create index mechanic_details_assigned_service_vehicle_idx
  on mechanic_details (assigned_service_vehicle_id) where assigned_service_vehicle_id is not null;

-- mechanic_certifications -----------------------------------------------
-- One row per certification so each can carry its own expiration date —
-- a flat text[] can't represent "cert X expires on date Y" per entry.

create table mechanic_certifications (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references user_company_memberships(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  certification_name text not null,
  issuing_organization text,
  issued_on date,
  expires_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz,
  constraint mechanic_certifications_date_order check (expires_on is null or issued_on is null or expires_on >= issued_on)
);

create index mechanic_certifications_membership_id_idx on mechanic_certifications (membership_id);
create index mechanic_certifications_company_id_idx on mechanic_certifications (company_id);
create index mechanic_certifications_expiring_idx
  on mechanic_certifications (company_id, expires_on) where expires_on is not null and deleted_at is null;

create trigger trg_mechanic_certifications_updated_at before update on mechanic_certifications
  for each row execute function set_updated_at();

-- mechanic_repair_categories ----------------------------------------------
-- "Approved repair categories" as a proper join to maintenance_types rather
-- than free text, so it stays consistent with what maintenance actually
-- tracks.

create table mechanic_repair_categories (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references user_company_memberships(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  maintenance_type_id uuid not null references maintenance_types(id),
  created_at timestamptz not null default now(),
  created_by uuid references user_profiles(id)
);

create unique index mechanic_repair_categories_unique_idx
  on mechanic_repair_categories (membership_id, maintenance_type_id);
create index mechanic_repair_categories_membership_id_idx on mechanic_repair_categories (membership_id);
create index mechanic_repair_categories_company_id_idx on mechanic_repair_categories (company_id);

-- RLS for the two new tables, matching driver_details/mechanic_details:
-- self can read their own row, leadership can read/write for the company,
-- nobody self-manages their own certifications or approved categories.

grant select, insert, update on mechanic_certifications to authenticated;
grant select, insert, delete on mechanic_repair_categories to authenticated;

alter table mechanic_certifications enable row level security;
alter table mechanic_repair_categories enable row level security;

create policy mechanic_certifications_select on mechanic_certifications
  for select to authenticated
  using (
    membership_id = auth_current_membership_id(company_id)
    or auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[])
  );
create policy mechanic_certifications_write on mechanic_certifications
  for insert to authenticated
  with check (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]));
create policy mechanic_certifications_update on mechanic_certifications
  for update to authenticated
  using (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]));

create policy mechanic_repair_categories_select on mechanic_repair_categories
  for select to authenticated
  using (
    membership_id = auth_current_membership_id(company_id)
    or auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[])
  );
create policy mechanic_repair_categories_write on mechanic_repair_categories
  for insert to authenticated
  with check (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]));
create policy mechanic_repair_categories_delete on mechanic_repair_categories
  for delete to authenticated
  using (auth_user_has_role(company_id, array['company_admin', 'supervisor']::user_role_code[]));

-- Widen the existing account-change audit trail to the detail tables too —
-- job title/shift/supervisor/license/certification edits are administrative
-- account changes in the same sense role/status changes are.
create trigger trg_audit_employee_details
  after insert or update on employee_details
  for each row execute function audit_log_trigger();
create trigger trg_audit_driver_details
  after insert or update on driver_details
  for each row execute function audit_log_trigger();
create trigger trg_audit_mechanic_details
  after insert or update on mechanic_details
  for each row execute function audit_log_trigger();
create trigger trg_audit_mechanic_certifications
  after insert or update on mechanic_certifications
  for each row execute function audit_log_trigger();

-- reset_employee_invitation -------------------------------------------------
-- "Reset invitation": revokes whatever's pending and issues a fresh token in
-- one call, rather than making the admin do it in two steps.

create or replace function reset_employee_invitation(p_invitation_id uuid)
returns table (invitation_id uuid, token text)
language plpgsql security definer set search_path = public
as $$
declare
  v_old employee_invitations%rowtype;
  v_token text;
begin
  select * into v_old from employee_invitations where id = p_invitation_id for update;
  if v_old.id is null then
    raise exception 'invitation not found';
  end if;
  if not auth_user_has_role(v_old.company_id, array['company_admin']::user_role_code[]) then
    raise exception 'not authorized to reset invitations for this company';
  end if;
  if v_old.status = 'accepted' then
    raise exception 'invitation has already been accepted';
  end if;

  update employee_invitations
  set status = 'revoked', revoked_by = auth.uid(), revoked_at = now()
  where id = v_old.id and status = 'pending';

  v_token := encode(gen_random_bytes(32), 'hex');
  insert into employee_invitations (company_id, email, role_id, token_hash, invited_by)
  values (v_old.company_id, v_old.email, v_old.role_id, encode(digest(v_token, 'sha256'), 'hex'), auth.uid())
  returning id into invitation_id;

  token := v_token;
  return next;
end;
$$;

grant execute on function reset_employee_invitation(uuid) to authenticated;
