-- Company membership: the actual access grant. A user_profiles row plus a
-- confirmed identity gets you nothing until there is an 'active' row here.

create table user_company_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references user_profiles(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  role_id uuid not null references user_roles(id),
  status membership_status not null default 'invited',
  primary_location_id uuid references company_locations(id),
  invited_by uuid references user_profiles(id),
  approved_by uuid references user_profiles(id),
  approved_at timestamptz,
  suspended_by uuid references user_profiles(id),
  suspended_at timestamptz,
  suspension_reason text,
  terminated_by uuid references user_profiles(id),
  terminated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz,
  constraint user_company_memberships_status_consistency check (
    (status <> 'active' or approved_at is not null)
    and (status <> 'suspended' or suspended_at is not null)
    and (status <> 'terminated' or terminated_at is not null)
  )
);

create unique index user_company_memberships_user_company_key
  on user_company_memberships (user_id, company_id) where deleted_at is null;
create index user_company_memberships_company_id_idx on user_company_memberships (company_id);
create index user_company_memberships_user_id_idx on user_company_memberships (user_id);
create index user_company_memberships_role_id_idx on user_company_memberships (role_id);
create index user_company_memberships_company_status_idx on user_company_memberships (company_id, status);

create trigger trg_user_company_memberships_updated_at before update on user_company_memberships
  for each row execute function set_updated_at();
create trigger trg_user_company_memberships_actor before insert or update on user_company_memberships
  for each row execute function set_actor_columns();

comment on table user_company_memberships is 'The access grant: a user has no access to a company''s data without an active row here.';

-- employee_details ----------------------------------------------------------
-- One row per membership (not per user) since employment details are
-- inherently company-specific.

create table employee_details (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references user_company_memberships(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  employee_number text,
  job_title text,
  home_location_id uuid references company_locations(id),
  hire_date date,
  termination_date date,
  emergency_contact_name text,
  emergency_contact_phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz
);

create unique index employee_details_membership_key on employee_details (membership_id);
create unique index employee_details_company_number_key
  on employee_details (company_id, employee_number) where employee_number is not null and deleted_at is null;
create index employee_details_company_id_idx on employee_details (company_id);

create trigger trg_employee_details_updated_at before update on employee_details
  for each row execute function set_updated_at();

-- driver_details --------------------------------------------------------

create table driver_details (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references user_company_memberships(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  license_number text,
  license_state text,
  license_class text,
  license_expires_on date,
  endorsements text[] not null default '{}',
  medical_cert_expires_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz
);

create unique index driver_details_membership_key on driver_details (membership_id);
create index driver_details_company_id_idx on driver_details (company_id);

create trigger trg_driver_details_updated_at before update on driver_details
  for each row execute function set_updated_at();

-- mechanic_details --------------------------------------------------------

create table mechanic_details (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references user_company_memberships(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  certifications text[] not null default '{}',
  specialty text,
  ase_certified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz
);

create unique index mechanic_details_membership_key on mechanic_details (membership_id);
create index mechanic_details_company_id_idx on mechanic_details (company_id);

create trigger trg_mechanic_details_updated_at before update on mechanic_details
  for each row execute function set_updated_at();

-- employee_invitations ----------------------------------------------------
-- Administrator-initiated invite: the admin already decided the role, so
-- acceptance activates the membership immediately (no separate approval
-- step) — contrast with company_invitation_codes below.

create table employee_invitations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  email text not null,
  role_id uuid not null references user_roles(id),
  status invitation_status not null default 'pending',
  token_hash text not null,
  invited_by uuid not null references user_profiles(id),
  accepted_by uuid references user_profiles(id),
  accepted_at timestamptz,
  revoked_by uuid references user_profiles(id),
  revoked_at timestamptz,
  expires_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index employee_invitations_token_hash_key on employee_invitations (token_hash);
create index employee_invitations_company_id_idx on employee_invitations (company_id);
create index employee_invitations_email_idx on employee_invitations (lower(email));
-- At most one *pending* invitation per (company, email) — resending means
-- revoking the old one first, never a silent duplicate.
create unique index employee_invitations_pending_unique_idx
  on employee_invitations (company_id, lower(email)) where status = 'pending';

create trigger trg_employee_invitations_updated_at before update on employee_invitations
  for each row execute function set_updated_at();

comment on table employee_invitations is 'Admin-initiated, pre-approved invites. Acceptance activates the membership directly.';

-- company_invitation_codes -------------------------------------------------
-- Self-service join code: redeeming one only creates a 'pending_approval'
-- membership — it can never grant access on its own. See
-- redeem_company_invitation_code() in 20260101000007_rbac_helpers.sql.

create table company_invitation_codes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  code text not null default generate_invitation_code(),
  default_role_id uuid not null references user_roles(id),
  max_uses integer check (max_uses is null or max_uses > 0),
  use_count integer not null default 0,
  is_active boolean not null default true,
  expires_at timestamptz,
  created_by uuid references user_profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint company_invitation_codes_use_count_within_max
    check (max_uses is null or use_count <= max_uses)
);

create unique index company_invitation_codes_code_key on company_invitation_codes (code);
create index company_invitation_codes_company_id_idx on company_invitation_codes (company_id);

create trigger trg_company_invitation_codes_updated_at before update on company_invitation_codes
  for each row execute function set_updated_at();

comment on table company_invitation_codes is 'Self-service join codes. Redemption always lands in pending_approval, never active.';
