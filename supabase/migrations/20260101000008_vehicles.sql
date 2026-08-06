create table vehicles (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  unit_number text not null,
  vin text,
  make text,
  model text,
  year integer check (year is null or year between 1980 and 2100),
  vehicle_type vehicle_type not null default 'street_sweeper',
  status vehicle_status not null default 'active',
  home_location_id uuid references company_locations(id),
  current_odometer integer check (current_odometer is null or current_odometer >= 0),
  current_engine_hours numeric(10, 1) check (current_engine_hours is null or current_engine_hours >= 0),
  purchase_date date,
  in_service_date date,
  retired_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  archived_at timestamptz,
  deleted_at timestamptz
);

create unique index vehicles_company_unit_key on vehicles (company_id, unit_number) where deleted_at is null;
create unique index vehicles_company_vin_key on vehicles (company_id, vin) where vin is not null and deleted_at is null;
create index vehicles_company_id_idx on vehicles (company_id);
create index vehicles_company_status_idx on vehicles (company_id, status);
create index vehicles_unit_number_trgm_idx on vehicles using gin (unit_number gin_trgm_ops);

create trigger trg_vehicles_updated_at before update on vehicles
  for each row execute function set_updated_at();
create trigger trg_vehicles_actor before insert or update on vehicles
  for each row execute function set_actor_columns();

-- vehicle_qr_codes ----------------------------------------------------------
-- Scanning the sticker on a unit jumps straight to "start pre-trip
-- inspection for this vehicle" on a driver's phone.

create table vehicle_qr_codes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id) on delete cascade,
  code text not null default generate_invitation_code(),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz
);

create unique index vehicle_qr_codes_code_key on vehicle_qr_codes (code);
create unique index vehicle_qr_codes_one_active_idx on vehicle_qr_codes (vehicle_id) where is_active and deleted_at is null;
create index vehicle_qr_codes_company_id_idx on vehicle_qr_codes (company_id);

create trigger trg_vehicle_qr_codes_updated_at before update on vehicle_qr_codes
  for each row execute function set_updated_at();

-- vehicle_assignments ---------------------------------------------------

create table vehicle_assignments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id) on delete cascade,
  driver_membership_id uuid not null references user_company_memberships(id),
  shift text,
  start_date date not null default current_date,
  end_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz,
  constraint vehicle_assignments_date_order check (end_date is null or end_date >= start_date)
);

-- A vehicle (or a driver) can only have one *open* assignment at a time.
create unique index vehicle_assignments_open_vehicle_idx
  on vehicle_assignments (vehicle_id) where end_date is null and deleted_at is null;
create unique index vehicle_assignments_open_driver_idx
  on vehicle_assignments (driver_membership_id) where end_date is null and deleted_at is null;
create index vehicle_assignments_company_id_idx on vehicle_assignments (company_id);
create index vehicle_assignments_vehicle_id_idx on vehicle_assignments (vehicle_id);
create index vehicle_assignments_driver_membership_id_idx on vehicle_assignments (driver_membership_id);

create trigger trg_vehicle_assignments_updated_at before update on vehicle_assignments
  for each row execute function set_updated_at();

-- trips -------------------------------------------------------------------

create table trips (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id),
  driver_membership_id uuid not null references user_company_memberships(id),
  route_name text,
  status trip_status not null default 'in_progress',
  start_odometer integer check (start_odometer is null or start_odometer >= 0),
  end_odometer integer check (end_odometer is null or end_odometer >= 0),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz,
  constraint trips_odometer_order check (end_odometer is null or start_odometer is null or end_odometer >= start_odometer),
  constraint trips_ended_consistency check (status <> 'completed' or ended_at is not null)
);

create index trips_company_id_idx on trips (company_id);
create index trips_vehicle_id_idx on trips (vehicle_id);
create index trips_driver_membership_id_idx on trips (driver_membership_id);
create unique index trips_open_driver_idx on trips (driver_membership_id) where status = 'in_progress' and deleted_at is null;

create trigger trg_trips_updated_at before update on trips
  for each row execute function set_updated_at();

-- vehicle_status_history / mileage / engine-hour history --------------------
-- All three are append-only and populated exclusively by triggers on
-- `vehicles` (see 20260101000015_triggers.sql) — there is deliberately no
-- direct-insert RLS policy for regular users on any of them.

create table vehicle_status_history (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id) on delete cascade,
  previous_status vehicle_status,
  new_status vehicle_status not null,
  reason text,
  changed_by uuid references user_profiles(id),
  changed_at timestamptz not null default now()
);

create index vehicle_status_history_vehicle_id_idx on vehicle_status_history (vehicle_id, changed_at desc);
create index vehicle_status_history_company_id_idx on vehicle_status_history (company_id);

create table vehicle_mileage_history (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id) on delete cascade,
  odometer integer not null check (odometer >= 0),
  source mileage_source not null,
  source_id uuid,
  recorded_by uuid references user_profiles(id),
  recorded_at timestamptz not null default now()
);

create index vehicle_mileage_history_vehicle_id_idx on vehicle_mileage_history (vehicle_id, recorded_at desc);
create index vehicle_mileage_history_company_id_idx on vehicle_mileage_history (company_id);

create table vehicle_engine_hour_history (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id) on delete cascade,
  engine_hours numeric(10, 1) not null check (engine_hours >= 0),
  source mileage_source not null,
  source_id uuid,
  recorded_by uuid references user_profiles(id),
  recorded_at timestamptz not null default now()
);

create index vehicle_engine_hour_history_vehicle_id_idx on vehicle_engine_hour_history (vehicle_id, recorded_at desc);
create index vehicle_engine_hour_history_company_id_idx on vehicle_engine_hour_history (company_id);
