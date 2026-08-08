-- maintenance_types ---------------------------------------------------------
-- company_id null = platform default (oil change, DOT inspection, etc.),
-- same pattern as inspection_templates.

create table maintenance_types (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade,
  name text not null,
  description text,
  default_interval_miles integer check (default_interval_miles is null or default_interval_miles > 0),
  default_interval_days integer check (default_interval_days is null or default_interval_days > 0),
  default_interval_engine_hours numeric(10, 1) check (default_interval_engine_hours is null or default_interval_engine_hours > 0),
  status active_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz
);

create unique index maintenance_types_company_name_idx
  on maintenance_types (company_id, name) where company_id is not null and deleted_at is null;
create unique index maintenance_types_platform_name_idx
  on maintenance_types (name) where company_id is null and deleted_at is null;
create index maintenance_types_company_id_idx on maintenance_types (company_id);

create trigger trg_maintenance_types_updated_at before update on maintenance_types
  for each row execute function set_updated_at();

-- maintenance_schedules -------------------------------------------------

create table maintenance_schedules (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id) on delete cascade,
  maintenance_type_id uuid not null references maintenance_types(id),
  interval_miles integer check (interval_miles is null or interval_miles > 0),
  interval_days integer check (interval_days is null or interval_days > 0),
  interval_engine_hours numeric(10, 1) check (interval_engine_hours is null or interval_engine_hours > 0),
  last_completed_at timestamptz,
  last_completed_odometer integer,
  next_due_at date,
  next_due_odometer integer,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz
);

create unique index maintenance_schedules_vehicle_type_key
  on maintenance_schedules (vehicle_id, maintenance_type_id) where deleted_at is null;
create index maintenance_schedules_company_id_idx on maintenance_schedules (company_id);
create index maintenance_schedules_vehicle_id_idx on maintenance_schedules (vehicle_id);
create index maintenance_schedules_next_due_idx on maintenance_schedules (company_id, next_due_at) where is_active;

create trigger trg_maintenance_schedules_updated_at before update on maintenance_schedules
  for each row execute function set_updated_at();

-- work_orders -----------------------------------------------------------

create table work_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id),
  opened_from work_order_source not null default 'manual',
  source_defect_id uuid references defect_reports(id),
  source_breakdown_id uuid references breakdown_reports(id),
  source_maintenance_schedule_id uuid references maintenance_schedules(id),
  assigned_mechanic_membership_id uuid references user_company_memberships(id),
  status work_order_status not null default 'open',
  summary text not null,
  opened_at timestamptz not null default now(),
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  archived_at timestamptz,
  deleted_at timestamptz,
  constraint work_orders_closed_consistency check (status not in ('completed', 'cancelled') or closed_at is not null)
);

create index work_orders_company_id_idx on work_orders (company_id);
create index work_orders_vehicle_id_idx on work_orders (vehicle_id);
create index work_orders_company_status_idx on work_orders (company_id, status);
create index work_orders_assigned_mechanic_idx on work_orders (assigned_mechanic_membership_id) where assigned_mechanic_membership_id is not null;

create trigger trg_work_orders_updated_at before update on work_orders
  for each row execute function set_updated_at();
create trigger trg_work_orders_actor before insert or update on work_orders
  for each row execute function set_actor_columns();

-- work_order_labor / work_order_parts ----------------------------------

create table work_order_labor (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null references work_orders(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  mechanic_membership_id uuid not null references user_company_memberships(id),
  description text,
  hours numeric(6, 2) not null check (hours > 0),
  hourly_rate numeric(10, 2) check (hourly_rate is null or hourly_rate >= 0),
  performed_at date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id)
);

create index work_order_labor_work_order_id_idx on work_order_labor (work_order_id);
create index work_order_labor_company_id_idx on work_order_labor (company_id);

create trigger trg_work_order_labor_updated_at before update on work_order_labor
  for each row execute function set_updated_at();

create table work_order_parts (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null references work_orders(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  part_name text not null,
  part_number text,
  quantity numeric(10, 2) not null default 1 check (quantity > 0),
  unit_cost numeric(10, 2) check (unit_cost is null or unit_cost >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id)
);

create index work_order_parts_work_order_id_idx on work_order_parts (work_order_id);
create index work_order_parts_company_id_idx on work_order_parts (company_id);

create trigger trg_work_order_parts_updated_at before update on work_order_parts
  for each row execute function set_updated_at();

-- maintenance_records -----------------------------------------------------

create table maintenance_records (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id),
  maintenance_type_id uuid not null references maintenance_types(id),
  schedule_id uuid references maintenance_schedules(id),
  work_order_id uuid references work_orders(id),
  performed_by_membership_id uuid references user_company_memberships(id),
  performed_at timestamptz not null default now(),
  odometer integer check (odometer is null or odometer >= 0),
  engine_hours numeric(10, 1) check (engine_hours is null or engine_hours >= 0),
  notes text,
  cost numeric(10, 2) check (cost is null or cost >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz
);

create index maintenance_records_company_id_idx on maintenance_records (company_id);
create index maintenance_records_vehicle_id_idx on maintenance_records (vehicle_id, performed_at desc);

create trigger trg_maintenance_records_updated_at before update on maintenance_records
  for each row execute function set_updated_at();
