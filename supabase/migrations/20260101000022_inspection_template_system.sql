-- Reusable inspection-template system: richer template/item authoring
-- fields, version preservation (a historical inspection always shows the
-- exact checklist it was submitted against), and the two per-item runtime
-- behaviors the spec calls for (automatic defect-report creation and a
-- vehicle-out-of-service trigger), wired the same way the fleet-management
-- migration wires vehicle-status automation: a SECURITY DEFINER trigger,
-- not client code.

-- inspections_insert is dropped here (and recreated at the end of this
-- file, with the new 'custom'-category branch) purely so the category
-- column below can change type — Postgres won't let a column's type change
-- while a policy still references it.
drop policy inspections_insert on inspections;

-- inspection_category: add 'custom' for future template types beyond the
-- three built-in ones (driver pre-trip/post-trip, mechanic morning) -------

alter type inspection_category rename to inspection_category_old;

create type inspection_category as enum ('pre_trip', 'post_trip', 'mechanical', 'custom');

alter table inspection_templates alter column category type inspection_category using category::text::inspection_category;
alter table inspections alter column category type inspection_category using category::text::inspection_category;

drop type inspection_category_old;

-- template_item_type: recreate with the exact response types the spec
-- calls for. No template currently uses 'pass_fail' or 'photo_required'
-- (see supabase/migrations/20260101000019_seed_reference_data.sql) — both
-- fold into 'pass_fail_na', and 'photo' becomes a per-item requirement flag
-- (requires_photo) rather than a response type, since a photo can be
-- attached to any item regardless of how it's answered.

alter type template_item_type rename to template_item_type_old;

create type template_item_type as enum ('pass_fail_na', 'yes_no', 'numeric', 'text');

alter table inspection_template_items alter column item_type drop default;
alter table inspection_template_items alter column item_type type template_item_type using (
  case item_type::text
    when 'pass_fail' then 'pass_fail_na'
    when 'pass_fail_na' then 'pass_fail_na'
    when 'photo_required' then 'pass_fail_na'
    when 'numeric' then 'numeric'
    when 'text' then 'text'
  end
)::template_item_type;
alter table inspection_template_items alter column item_type set default 'pass_fail_na';

drop type template_item_type_old;

create type inspection_completion_rule as enum ('all_items_required', 'required_items_only');

-- inspection_templates: the rest of the record -------------------------

alter table inspection_templates
  add column description text,
  add column vehicle_type vehicle_type,
  add column effective_date date not null default current_date,
  add column completion_rule inspection_completion_rule not null default 'required_items_only',
  add column requires_signature boolean not null default true,
  add column requires_gps boolean not null default true,
  add column requires_photos boolean not null default false,
  add column requires_video boolean not null default false,
  add column allow_supervisor_override boolean not null default true,
  add column supervisor_override_rules text,
  -- Governs who may submit a 'custom'-category inspection against this
  -- template (see the inspections_insert policy below). Ignored for
  -- pre_trip/post_trip/mechanical, which keep their existing hardcoded
  -- driver/mechanic mapping so that established, already-tested behavior
  -- doesn't shift underfoot.
  add column performed_by_role user_role_code,
  add column custom_type_label text,
  add column family_id uuid;

-- Every existing template becomes the first version of its own family.
update inspection_templates set family_id = id where family_id is null;
alter table inspection_templates alter column family_id set not null;
alter table inspection_templates alter column family_id set default gen_random_uuid();

alter table inspection_templates
  add constraint inspection_templates_custom_role_required
    check (category <> 'custom' or performed_by_role is not null);

-- Version numbers are now scoped to a template family (one logical
-- template evolving over time), not to company+category — two unrelated
-- templates (e.g. a company's own pre-trip template and a vehicle-type-
-- specific variant) can each legitimately have a "version 1".
drop index if exists inspection_templates_company_version_idx;
drop index if exists inspection_templates_platform_version_idx;

create unique index inspection_templates_family_version_idx
  on inspection_templates (family_id, version) where deleted_at is null;

-- Exactly one *current* version per family — this is what
-- create_template_version() below maintains, and what an inspection's
-- template_id should generally resolve to for new inspections.
create unique index inspection_templates_one_active_per_family_idx
  on inspection_templates (family_id) where is_active and deleted_at is null;

create index inspection_templates_family_id_idx on inspection_templates (family_id);
create index inspection_templates_vehicle_type_idx on inspection_templates (vehicle_type) where vehicle_type is not null;

-- inspection_template_items: the rest of the record ---------------------

alter table inspection_template_items
  add column section text,
  add column instructions text,
  add column severity severity_level not null default 'medium',
  add column requires_video boolean not null default false,
  add column auto_creates_defect boolean not null default false,
  add column triggers_out_of_service boolean not null default false,
  add column conditional_parent_item_id uuid references inspection_template_items(id) on delete set null,
  add column conditional_trigger_value text;

alter table inspection_template_items
  add constraint inspection_template_items_conditional_needs_value
    check (conditional_parent_item_id is null or conditional_trigger_value is not null);

create index inspection_template_items_conditional_parent_idx
  on inspection_template_items (conditional_parent_item_id) where conditional_parent_item_id is not null;

-- inspection_responses: room for every item_type's answer, not just
-- pass/fail/N/A -----------------------------------------------------------

alter table inspection_responses
  add column numeric_value numeric,
  add column text_value text,
  add column boolean_value boolean;

-- inspections: a place to actually hold the "required signature" a
-- template can demand -----------------------------------------------------

alter table inspections
  add column signature_data text,
  add column signed_at timestamptz;

-- create_template_version -----------------------------------------------
-- Clones a template and all of its items into a new, higher-versioned row
-- in the same family, remaps conditional-follow-up parent references onto
-- the new item ids, and deactivates every other version in the family so
-- exactly one stays current. The old version (and every inspection that
-- already points at it) is untouched — that's the whole mechanism behind
-- "historical inspections keep showing the exact checklist used at
-- submission time": an inspection's template_id never repoints itself.

create or replace function create_template_version(p_source_template_id uuid)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_source inspection_templates%rowtype;
  v_new_id uuid;
  v_next_version integer;
  v_item record;
  v_id_map jsonb := '{}'::jsonb;
  v_new_item_id uuid;
begin
  select * into v_source from inspection_templates where id = p_source_template_id and deleted_at is null;
  if v_source.id is null then
    raise exception 'template not found';
  end if;

  if v_source.company_id is not null then
    if not auth_user_has_role(v_source.company_id, array['company_admin']::user_role_code[]) then
      raise exception 'not authorized to version this template';
    end if;
  elsif not is_platform_super_admin() then
    raise exception 'only a platform administrator can version a platform-default template';
  end if;

  select coalesce(max(version), 0) + 1 into v_next_version
  from inspection_templates where family_id = v_source.family_id;

  -- Deactivate every existing version in the family *before* inserting the
  -- new active one — inspection_templates_one_active_per_family_idx allows
  -- only one active row per family at a time, so doing this the other way
  -- around (insert-then-deactivate) would collide with the source row's
  -- own still-active state for the instant both exist.
  update inspection_templates set is_active = false where family_id = v_source.family_id;

  insert into inspection_templates (
    company_id, category, name, description, vehicle_type, family_id, version, is_active,
    effective_date, completion_rule, requires_signature, requires_gps, requires_photos, requires_video,
    allow_supervisor_override, supervisor_override_rules, performed_by_role, custom_type_label
  )
  values (
    v_source.company_id, v_source.category, v_source.name, v_source.description, v_source.vehicle_type,
    v_source.family_id, v_next_version, true,
    current_date, v_source.completion_rule, v_source.requires_signature, v_source.requires_gps,
    v_source.requires_photos, v_source.requires_video,
    v_source.allow_supervisor_override, v_source.supervisor_override_rules, v_source.performed_by_role,
    v_source.custom_type_label
  )
  returning id into v_new_id;

  for v_item in
    select * from inspection_template_items
    where template_id = p_source_template_id and deleted_at is null
    order by sort_order
  loop
    insert into inspection_template_items (
      template_id, company_id, section, label, instructions, item_type, sort_order, is_required,
      requires_photo, requires_video, severity, auto_creates_defect, triggers_out_of_service,
      conditional_trigger_value
    )
    values (
      v_new_id, v_source.company_id, v_item.section, v_item.label, v_item.instructions, v_item.item_type,
      v_item.sort_order, v_item.is_required,
      v_item.requires_photo, v_item.requires_video, v_item.severity, v_item.auto_creates_defect,
      v_item.triggers_out_of_service, v_item.conditional_trigger_value
    )
    returning id into v_new_item_id;

    v_id_map := v_id_map || jsonb_build_object(v_item.id::text, v_new_item_id::text);
  end loop;

  for v_item in
    select * from inspection_template_items
    where template_id = p_source_template_id and deleted_at is null and conditional_parent_item_id is not null
  loop
    update inspection_template_items
    set conditional_parent_item_id = (v_id_map ->> v_item.conditional_parent_item_id::text)::uuid
    where id = (v_id_map ->> v_item.id::text)::uuid;
  end loop;

  return v_new_id;
end;
$$;

grant execute on function create_template_version(uuid) to authenticated;

-- reorder_template_items -----------------------------------------------
-- The drag-and-drop/ordered admin editor's save action: a single atomic
-- reassignment of sort_order for a whole template's items. Done in two
-- passes through temporary negative offsets so the
-- (template_id, sort_order) unique index is never violated mid-update —
-- the same collision a client doing plain sequential UPDATEs over separate
-- PostgREST requests would otherwise risk (each is its own transaction).

create or replace function reorder_template_items(p_template_id uuid, p_ordered_item_ids uuid[])
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_template_row_id uuid;
  v_company_id uuid;
  v_item_id uuid;
  v_index integer := 0;
begin
  select id, company_id into v_template_row_id, v_company_id
  from inspection_templates where id = p_template_id and deleted_at is null;

  if v_template_row_id is null then
    raise exception 'template not found';
  end if;

  if v_company_id is not null then
    if not auth_user_has_role(v_company_id, array['company_admin']::user_role_code[]) then
      raise exception 'not authorized to reorder this template''s items';
    end if;
  elsif not is_platform_super_admin() then
    raise exception 'only a platform administrator can reorder a platform-default template''s items';
  end if;

  foreach v_item_id in array p_ordered_item_ids loop
    v_index := v_index + 1;
    update inspection_template_items set sort_order = -v_index where id = v_item_id and template_id = p_template_id;
  end loop;

  v_index := 0;
  foreach v_item_id in array p_ordered_item_ids loop
    v_index := v_index + 1;
    update inspection_template_items set sort_order = v_index where id = v_item_id and template_id = p_template_id;
  end loop;
end;
$$;

grant execute on function reorder_template_items(uuid, uuid[]) to authenticated;

-- sync_defect_and_status_from_response ------------------------------------
-- The runtime half of a template item's auto_creates_defect /
-- triggers_out_of_service flags. Fires only for the two response types
-- where "did this fail" is unambiguous (pass_fail_na's 'fail', yes_no's
-- 'false') — numeric/text thresholds are a template-authoring feature this
-- v1 doesn't attempt to generalize.

create or replace function sync_defect_and_status_from_response()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_item inspection_template_items%rowtype;
  v_inspection inspections%rowtype;
  v_reporter uuid;
  v_is_failing boolean;
  v_was_failing boolean := false;
begin
  select * into v_item from inspection_template_items where id = NEW.template_item_id;
  if v_item.id is null or (not v_item.auto_creates_defect and not v_item.triggers_out_of_service) then
    return NEW;
  end if;

  v_is_failing := (v_item.item_type = 'pass_fail_na' and NEW.result = 'fail')
    or (v_item.item_type = 'yes_no' and NEW.boolean_value = false);

  -- Only fire on the transition *into* a failing answer — re-saving an
  -- already-failing response (e.g. adding a note before submit) shouldn't
  -- create a second defect report or redundantly re-set the vehicle status.
  if TG_OP = 'UPDATE' then
    v_was_failing := (v_item.item_type = 'pass_fail_na' and OLD.result = 'fail')
      or (v_item.item_type = 'yes_no' and OLD.boolean_value = false);
  end if;

  if not v_is_failing or v_was_failing then
    return NEW;
  end if;

  select * into v_inspection from inspections where id = NEW.inspection_id;
  select m.user_id into v_reporter
  from user_company_memberships m where m.id = v_inspection.inspector_membership_id;

  if v_item.auto_creates_defect then
    insert into defect_reports (company_id, vehicle_id, source_type, source_inspection_id, severity, description, reported_by)
    values (
      NEW.company_id, v_inspection.vehicle_id, 'inspection', v_inspection.id, v_item.severity,
      coalesce(nullif(trim(NEW.notes), ''), v_item.label || ' failed inspection.'),
      coalesce(v_reporter, v_inspection.created_by)
    );
  end if;

  if v_item.triggers_out_of_service then
    perform set_config('app.vehicle_status_reason', 'Auto: failed inspection item — ' || v_item.label, true);
    update vehicles set status = 'out_of_service' where id = v_inspection.vehicle_id and status <> 'retired';
  end if;

  return NEW;
end;
$$;

create trigger trg_sync_defect_and_status_from_response
  after insert or update on inspection_responses
  for each row execute function sync_defect_and_status_from_response();

-- inspections_insert: recreate with the 'custom' category path added -----
-- A custom-category inspection is only insertable by the role its template
-- names (performed_by_role, made NOT NULL for category='custom' above) —
-- everything else about this policy is unchanged from 20260101000017.

create policy inspections_insert on inspections for insert to authenticated
  with check (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or (
      inspector_membership_id = auth_current_membership_id(company_id)
      and (
        (category in ('pre_trip', 'post_trip') and auth_user_has_role(company_id, array['driver']::user_role_code[]))
        or (category = 'mechanical' and auth_user_has_role(company_id, array['mechanic']::user_role_code[]))
        or (
          category = 'custom'
          and exists (
            select 1 from inspection_templates t
            where t.id = template_id
              and t.performed_by_role is not null
              and auth_user_has_role(company_id, array[t.performed_by_role]::user_role_code[])
          )
        )
      )
    )
  );
