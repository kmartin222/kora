-- inspection_templates / inspection_template_items --------------------------
-- company_id null = platform default template, seeded once and usable by
-- every company; non-null = a company's own customized template. Mirrors the
-- role_permissions pattern in 20260101000005.

create table inspection_templates (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade,
  category inspection_category not null,
  name text not null,
  version integer not null default 1 check (version > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  archived_at timestamptz,
  deleted_at timestamptz
);

create unique index inspection_templates_company_version_idx
  on inspection_templates (company_id, category, version) where company_id is not null and deleted_at is null;
create unique index inspection_templates_platform_version_idx
  on inspection_templates (category, version) where company_id is null and deleted_at is null;
create index inspection_templates_company_id_idx on inspection_templates (company_id);

create trigger trg_inspection_templates_updated_at before update on inspection_templates
  for each row execute function set_updated_at();

create table inspection_template_items (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references inspection_templates(id) on delete cascade,
  company_id uuid references companies(id) on delete cascade,
  label text not null,
  item_type template_item_type not null default 'pass_fail_na',
  sort_order integer not null default 0,
  is_required boolean not null default true,
  requires_photo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz
);

create unique index inspection_template_items_sort_key
  on inspection_template_items (template_id, sort_order) where deleted_at is null;
create index inspection_template_items_template_id_idx on inspection_template_items (template_id);

create trigger trg_inspection_template_items_updated_at before update on inspection_template_items
  for each row execute function set_updated_at();

-- inspections ---------------------------------------------------------------

create table inspections (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id),
  template_id uuid not null references inspection_templates(id),
  trip_id uuid references trips(id),
  inspector_membership_id uuid not null references user_company_memberships(id),
  category inspection_category not null,
  status inspection_status not null default 'in_progress',
  odometer integer check (odometer is null or odometer >= 0),
  engine_hours numeric(10, 1) check (engine_hours is null or engine_hours >= 0),
  gps_lat numeric(9, 6),
  gps_lng numeric(9, 6),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  reviewed_by uuid references user_profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id),
  deleted_at timestamptz,
  constraint inspections_submitted_consistency
    check (status = 'in_progress' or submitted_at is not null),
  constraint inspections_reviewed_consistency
    check (status <> 'reviewed' or (reviewed_by is not null and reviewed_at is not null))
);

create index inspections_company_id_idx on inspections (company_id);
create index inspections_vehicle_id_idx on inspections (vehicle_id, started_at desc);
create index inspections_inspector_membership_id_idx on inspections (inspector_membership_id);
create index inspections_company_status_idx on inspections (company_id, status);
create index inspections_trip_id_idx on inspections (trip_id) where trip_id is not null;

create trigger trg_inspections_updated_at before update on inspections
  for each row execute function set_updated_at();
create trigger trg_inspections_actor before insert or update on inspections
  for each row execute function set_actor_columns();

-- inspection_responses --------------------------------------------------

create table inspection_responses (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null references inspections(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  template_item_id uuid not null references inspection_template_items(id),
  result check_result,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references user_profiles(id),
  updated_by uuid references user_profiles(id)
);

create unique index inspection_responses_item_key on inspection_responses (inspection_id, template_item_id);
create index inspection_responses_company_id_idx on inspection_responses (company_id);
create index inspection_responses_inspection_id_idx on inspection_responses (inspection_id);

create trigger trg_inspection_responses_updated_at before update on inspection_responses
  for each row execute function set_updated_at();

-- inspection_media ------------------------------------------------------
-- Metadata only — the bytes live in the `inspection-media` storage bucket
-- (20260101000017_storage.sql). captured_at_client / gps are exactly that:
-- client-reported. uploaded_at is stamped server-side and is what's treated
-- as authoritative for "when did this actually arrive" — see docs/RLS_MODEL.md
-- on why neither is ever treated as unquestionable proof on its own.

create table inspection_media (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null references inspections(id) on delete cascade,
  response_id uuid references inspection_responses(id) on delete set null,
  company_id uuid not null references companies(id) on delete cascade,
  storage_bucket text not null default 'inspection-media',
  storage_path text not null,
  captured_at_client timestamptz,
  gps_lat numeric(9, 6),
  gps_lng numeric(9, 6),
  uploaded_at timestamptz not null default now(),
  uploaded_by uuid references user_profiles(id),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index inspection_media_storage_key on inspection_media (storage_bucket, storage_path);
create index inspection_media_inspection_id_idx on inspection_media (inspection_id);
create index inspection_media_company_id_idx on inspection_media (company_id);
