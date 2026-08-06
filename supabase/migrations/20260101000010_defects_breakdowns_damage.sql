create table defect_reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id),
  source_type defect_source_type not null default 'manual',
  source_inspection_id uuid references inspections(id),
  -- work_order_id references work_orders(id), added in 20260101000014_cross_references.sql
  -- (work_orders doesn't exist yet at this point in the migration sequence)
  severity severity_level not null default 'medium',
  status defect_status not null default 'open',
  description text not null,
  reported_by uuid not null references user_profiles(id),
  resolved_by uuid references user_profiles(id),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  archived_at timestamptz,
  deleted_at timestamptz,
  constraint defect_reports_resolved_consistency
    check (status <> 'resolved' or (resolved_by is not null and resolved_at is not null))
);

create index defect_reports_company_id_idx on defect_reports (company_id);
create index defect_reports_vehicle_id_idx on defect_reports (vehicle_id);
create index defect_reports_company_status_idx on defect_reports (company_id, status);

create trigger trg_defect_reports_updated_at before update on defect_reports
  for each row execute function set_updated_at();
create trigger trg_defect_reports_actor before insert or update on defect_reports
  for each row execute function set_actor_columns();

-- breakdown_reports -----------------------------------------------------
-- A driver can only ever create one of these and read its status. Nothing on
-- this table lets a driver dispatch anyone — see dispatch_decisions below and
-- docs/RLS_MODEL.md for how that separation is enforced by RLS, not just app
-- logic.

create table breakdown_reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id),
  driver_membership_id uuid not null references user_company_memberships(id),
  trip_id uuid references trips(id),
  status breakdown_status not null default 'reported',
  description text not null,
  gps_lat numeric(9, 6),
  gps_lng numeric(9, 6),
  reported_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz
);

create index breakdown_reports_company_id_idx on breakdown_reports (company_id);
create index breakdown_reports_vehicle_id_idx on breakdown_reports (vehicle_id);
create index breakdown_reports_company_status_idx on breakdown_reports (company_id, status);

create trigger trg_breakdown_reports_updated_at before update on breakdown_reports
  for each row execute function set_updated_at();
create trigger trg_breakdown_reports_actor before insert or update on breakdown_reports
  for each row execute function set_actor_columns();

-- damage_reports ----------------------------------------------------------
-- The review decision lives inline (decision/decided_by/decided_at/rationale)
-- rather than in a separate table — but RLS still restricts who may set
-- those columns (supervisor/company_admin only) and every change is
-- captured by the audit trigger. See docs/RLS_MODEL.md.

create table damage_reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id),
  source_type damage_source_type not null default 'manual',
  source_inspection_id uuid references inspections(id),
  source_breakdown_id uuid references breakdown_reports(id),
  reported_by uuid not null references user_profiles(id),
  description text not null,
  estimated_cost numeric(10, 2) check (estimated_cost is null or estimated_cost >= 0),
  decision damage_review_decision not null default 'pending',
  decided_by uuid references user_profiles(id),
  decided_at timestamptz,
  decision_rationale text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  archived_at timestamptz,
  deleted_at timestamptz,
  constraint damage_reports_decision_consistency
    check (decision = 'pending' or (decided_by is not null and decided_at is not null))
);

create index damage_reports_company_id_idx on damage_reports (company_id);
create index damage_reports_vehicle_id_idx on damage_reports (vehicle_id);
create index damage_reports_company_decision_idx on damage_reports (company_id, decision);

create trigger trg_damage_reports_updated_at before update on damage_reports
  for each row execute function set_updated_at();
create trigger trg_damage_reports_actor before insert or update on damage_reports
  for each row execute function set_actor_columns();

-- dispatch_decisions --------------------------------------------------------
-- The office's decision on a breakdown report. Drivers have no write access
-- to this table at all (enforced by RLS).

create table dispatch_decisions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  breakdown_report_id uuid not null references breakdown_reports(id) on delete cascade,
  decided_by uuid not null references user_profiles(id),
  outcome dispatch_outcome not null,
  assigned_mechanic_membership_id uuid references user_company_memberships(id),
  notes text,
  decided_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz,
  constraint dispatch_decisions_mechanic_required
    check (outcome <> 'mechanic_dispatched' or assigned_mechanic_membership_id is not null)
);

create index dispatch_decisions_company_id_idx on dispatch_decisions (company_id);
create index dispatch_decisions_breakdown_report_id_idx on dispatch_decisions (breakdown_report_id);

create trigger trg_dispatch_decisions_updated_at before update on dispatch_decisions
  for each row execute function set_updated_at();
create trigger trg_dispatch_decisions_actor before insert or update on dispatch_decisions
  for each row execute function set_actor_columns();

-- service_calls -------------------------------------------------------------
-- Roadside vendor coordination (tow, mobile repair) — distinct from internal
-- work_orders, which represent shop labor.

create table service_calls (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  breakdown_report_id uuid references breakdown_reports(id),
  vehicle_id uuid not null references vehicles(id),
  vendor_name text not null,
  vendor_phone text,
  service_type service_call_type not null,
  status service_call_status not null default 'requested',
  requested_by uuid not null references user_profiles(id),
  requested_at timestamptz not null default now(),
  arrived_at timestamptz,
  completed_at timestamptz,
  cost numeric(10, 2) check (cost is null or cost >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz
);

create index service_calls_company_id_idx on service_calls (company_id);
create index service_calls_breakdown_report_id_idx on service_calls (breakdown_report_id) where breakdown_report_id is not null;
create index service_calls_vehicle_id_idx on service_calls (vehicle_id);

create trigger trg_service_calls_updated_at before update on service_calls
  for each row execute function set_updated_at();
create trigger trg_service_calls_actor before insert or update on service_calls
  for each row execute function set_actor_columns();
