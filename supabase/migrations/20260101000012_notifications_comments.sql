-- notifications ---------------------------------------------------------
-- Strictly private to the recipient — not even a company_admin can read
-- another user's notification inbox through RLS (see docs/RLS_MODEL.md).
-- Populated by application/Edge Function logic using the service role, not
-- by client inserts.

create table notifications (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  user_id uuid not null references user_profiles(id) on delete cascade,
  type notification_type not null,
  title text not null,
  body text,
  payload jsonb not null default '{}'::jsonb,
  entity_type entity_type,
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_id_idx on notifications (user_id, created_at desc);
create index notifications_user_unread_idx on notifications (user_id) where read_at is null;
create index notifications_company_id_idx on notifications (company_id);

-- notification_preferences -----------------------------------------------

create table notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references user_profiles(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  type notification_type not null,
  in_app_enabled boolean not null default true,
  email_enabled boolean not null default true,
  push_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index notification_preferences_user_company_type_key
  on notification_preferences (user_id, company_id, type);

create trigger trg_notification_preferences_updated_at before update on notification_preferences
  for each row execute function set_updated_at();

-- comments ----------------------------------------------------------------
-- Generic discussion thread attachable to any of the entity_type values —
-- work order back-and-forth, a question on a defect report, etc.

create table comments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  entity_type entity_type not null,
  entity_id uuid not null,
  author_id uuid not null references user_profiles(id),
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index comments_entity_idx on comments (entity_type, entity_id, created_at);
create index comments_company_id_idx on comments (company_id);

create trigger trg_comments_updated_at before update on comments
  for each row execute function set_updated_at();

-- attachments ---------------------------------------------------------------
-- General file attachments (invoices, receipts, extra photos) beyond the
-- inspection-specific inspection_media table. Metadata only.

create table attachments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  entity_type entity_type not null,
  entity_id uuid not null,
  storage_bucket text not null,
  storage_path text not null,
  file_name text not null,
  content_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  uploaded_by uuid references user_profiles(id),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index attachments_storage_key on attachments (storage_bucket, storage_path);
create index attachments_entity_idx on attachments (entity_type, entity_id);
create index attachments_company_id_idx on attachments (company_id);
