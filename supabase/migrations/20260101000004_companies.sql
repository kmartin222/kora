-- Tenant root. Every operational table in this schema eventually traces back
-- to a company_id — see docs/FLEETGUARD_ARCHITECTURE_PLAN.md §3-4 and
-- docs/RLS_MODEL.md for how that scoping is enforced.

create table companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  status active_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid, -- FK added in 20260101000005 once user_profiles exists
  updated_by uuid,
  archived_at timestamptz,
  deleted_at timestamptz,
  constraint companies_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create unique index companies_slug_key on companies (slug) where deleted_at is null;

create trigger trg_companies_updated_at before update on companies
  for each row execute function set_updated_at();

comment on table companies is 'Tenant root. One row per customer organization.';

-- company_locations -----------------------------------------------------

create table company_locations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  name text not null,
  address_line1 text,
  address_line2 text,
  city text,
  state text,
  postal_code text,
  country text not null default 'US',
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  is_primary boolean not null default false,
  status active_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid,
  updated_by uuid,
  archived_at timestamptz,
  deleted_at timestamptz
);

create unique index company_locations_company_name_key
  on company_locations (company_id, name) where deleted_at is null;
create index company_locations_company_id_idx on company_locations (company_id);

-- Only one primary location per company.
create unique index company_locations_one_primary_idx
  on company_locations (company_id) where is_primary and deleted_at is null;

create trigger trg_company_locations_updated_at before update on company_locations
  for each row execute function set_updated_at();

comment on table company_locations is 'Yards / depots a company operates out of.';
