-- audit_logs ------------------------------------------------------------
-- Insert-only. No UPDATE or DELETE policy is ever granted to any role,
-- including company_admin — see 20260101000016_rls_policies.sql. Populated
-- by the audit_log_trigger() function (20260101000015_triggers.sql), never
-- by direct client inserts.

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  -- null is allowed for platform-level actions not tied to one company
  -- (e.g. granting a platform_admins row).
  company_id uuid references companies(id),
  actor_id uuid references user_profiles(id),
  actor_role user_role_code,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before jsonb,
  after jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_company_id_idx on audit_logs (company_id, created_at desc);
create index audit_logs_entity_idx on audit_logs (entity_type, entity_id);
create index audit_logs_actor_id_idx on audit_logs (actor_id);

comment on table audit_logs is 'Immutable. No role — including company_admin — may UPDATE or DELETE a row here.';

-- ai_damage_reviews / ai_damage_findings -------------------------------------
-- Schema-only in v1 per the architecture plan (§16): nothing writes to these
-- tables yet, and there is deliberately no client INSERT policy for either —
-- see 20260101000016_rls_policies.sql. When real AI analysis ships, it will
-- run through a service-role Edge Function; a human review_status is always
-- required before a finding can influence a damage decision (damage_reports
-- stays the sole source of truth for that).

create table ai_damage_reviews (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  media_id uuid not null references inspection_media(id) on delete cascade,
  model_name text not null,
  model_version text not null,
  status ai_review_run_status not null default 'not_analyzed',
  requested_at timestamptz not null default now(),
  completed_at timestamptz,
  summary text,
  overall_confidence numeric(4, 3) check (overall_confidence is null or overall_confidence between 0 and 1),
  reviewed_by uuid references user_profiles(id),
  review_status ai_review_status not null default 'unreviewed',
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ai_damage_reviews_review_consistency
    check (review_status = 'unreviewed' or (reviewed_by is not null and reviewed_at is not null))
);

create index ai_damage_reviews_company_id_idx on ai_damage_reviews (company_id);
create index ai_damage_reviews_media_id_idx on ai_damage_reviews (media_id);

create trigger trg_ai_damage_reviews_updated_at before update on ai_damage_reviews
  for each row execute function set_updated_at();

create table ai_damage_findings (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references ai_damage_reviews(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  finding_type text not null,
  confidence numeric(4, 3) check (confidence is null or confidence between 0 and 1),
  bounding_box jsonb,
  description text,
  -- null = not yet individually reviewed; a human can confirm or reject each
  -- finding independently of the review's overall status.
  human_confirmed boolean,
  created_at timestamptz not null default now()
);

create index ai_damage_findings_review_id_idx on ai_damage_findings (review_id);
create index ai_damage_findings_company_id_idx on ai_damage_findings (company_id);
