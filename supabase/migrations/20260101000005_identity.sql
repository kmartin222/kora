-- Identity layer: one user_profiles row per Supabase auth user, plus the
-- platform-wide role catalog. Company membership (and therefore company
-- access) is handled separately in 20260101000006 — a user_profiles row by
-- itself grants no access to any company's data.

create table user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  avatar_url text,
  -- Platform-level kill switch, independent of any per-company membership
  -- status. Used sparingly (e.g. a compromised account) — see docs/RLS_MODEL.md.
  status active_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz
);

create index user_profiles_email_idx on user_profiles (lower(email));

create trigger trg_user_profiles_updated_at before update on user_profiles
  for each row execute function set_updated_at();

comment on table user_profiles is 'One row per authenticated identity. Not company-scoped — see user_company_memberships.';

-- Now that user_profiles exists, wire up the FKs we deferred on companies.
alter table companies
  add constraint companies_created_by_fkey foreign key (created_by) references user_profiles(id),
  add constraint companies_updated_by_fkey foreign key (updated_by) references user_profiles(id);
alter table company_locations
  add constraint company_locations_created_by_fkey foreign key (created_by) references user_profiles(id),
  add constraint company_locations_updated_by_fkey foreign key (updated_by) references user_profiles(id);

-- Auto-provision a user_profiles row whenever a new Supabase auth user is
-- created (self-signup, admin-created employee, or invitation acceptance —
-- all of them create an auth.users row one way or another).
create or replace function handle_new_auth_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.user_profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_auth_user();

-- user_roles --------------------------------------------------------------
-- Platform-wide role catalog. A table (not just the user_role_code enum) so
-- role_permissions and user_company_memberships have a stable FK target and
-- so per-company custom roles are a schema-compatible future addition.

create table user_roles (
  id uuid primary key default gen_random_uuid(),
  code user_role_code not null,
  name text not null,
  description text,
  is_system boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index user_roles_code_key on user_roles (code);

create trigger trg_user_roles_updated_at before update on user_roles
  for each row execute function set_updated_at();

comment on table user_roles is 'Platform-wide role catalog (driver, mechanic, dispatcher, supervisor, company_admin, super_admin).';

-- role_permissions ----------------------------------------------------------
-- Mirrors the app-layer capability matrix (src/lib/permissions/matrix.ts) so
-- the two never silently drift — this table is the source of truth an admin
-- UI would eventually edit; the client matrix should be generated from it.

create table role_permissions (
  id uuid primary key default gen_random_uuid(),
  role_id uuid not null references user_roles(id) on delete cascade,
  -- null = platform default; a company-specific override is a future
  -- capability, not used by v1's seed data.
  company_id uuid references companies(id) on delete cascade,
  permission_code text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index role_permissions_role_company_perm_key
  on role_permissions (role_id, coalesce(company_id, '00000000-0000-0000-0000-000000000000'::uuid), permission_code);
create index role_permissions_company_id_idx on role_permissions (company_id) where company_id is not null;

create trigger trg_role_permissions_updated_at before update on role_permissions
  for each row execute function set_updated_at();

-- platform_admins -----------------------------------------------------------
-- Deliberately small, deliberately separate from company membership. Holding
-- a company membership with role 'super_admin' grants nothing by itself —
-- platform-wide authority requires an active row here, and every grant/revoke
-- is audited (see the trigger in 20260101000015_triggers.sql).

create table platform_admins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references user_profiles(id) on delete cascade,
  granted_by uuid references user_profiles(id),
  granted_at timestamptz not null default now(),
  revoked_by uuid references user_profiles(id),
  revoked_at timestamptz,
  notes text,
  constraint platform_admins_revoked_consistency
    check ((revoked_at is null) = (revoked_by is null))
);

create unique index platform_admins_active_user_idx
  on platform_admins (user_id) where revoked_at is null;

comment on table platform_admins is 'Explicit, audited grants of platform super-admin authority. Never inferred from a role on a company membership.';
