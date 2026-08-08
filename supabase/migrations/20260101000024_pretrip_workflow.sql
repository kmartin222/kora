-- The driver pre-trip workflow's submission-side schema: device-vs-server
-- timestamps, a driver-adjustable severity per response, a slot for the ten
-- standardized walk-around photos (distinct from a per-item requires_photo
-- attachment), and submit_inspection() — the one path that finalizes an
-- inspection, validating completion/signature/GPS/photo requirements and
-- enforcing that a critical failure blocks trip start unless a supervisor
-- or company_admin supplies an override reason.

alter table inspections
  add column device_started_at timestamptz,
  add column device_submitted_at timestamptz,
  add column override_by uuid references user_profiles(id),
  add column override_reason text;

comment on column inspections.device_started_at is 'Client-reported clock at inspection start — kept alongside started_at (server-stamped) so a clock-skewed device is visible, never trusted on its own.';
comment on column inspections.device_submitted_at is 'Client-reported clock at submission — see device_started_at.';

-- inspection_responses.severity: the template item carries a *default*
-- severity, but the person actually looking at the defect may need to
-- raise or lower it for this specific occurrence (a hairline crack vs. a
-- shattered windshield are both "Windshield: fail").
alter table inspection_responses
  add column severity severity_level;

-- inspection_media.photo_slot: the ten standardized pre-trip photos
-- (front/rear/etc.) document the vehicle as a whole, not one checklist
-- item's pass/fail — response_id stays null for these.
alter table inspection_media
  add column photo_slot text;

create index inspection_media_photo_slot_idx on inspection_media (inspection_id, photo_slot) where photo_slot is not null;

-- Fix: a 'flagged' inspection unconditionally set the vehicle to
-- 'inspection_required', even if the vehicle had already been moved to a
-- more severe state (out_of_service, breakdown_reported, or somewhere in
-- the repair pipeline) by a triggers_out_of_service item earlier in the
-- same inspection (see sync_defect_and_status_from_response, which fires
-- per-response as the driver answers, ahead of submit_inspection's final
-- status update). This was latent in 20260101000021 — nothing exercised
-- the flagged path against an already-out_of_service vehicle until the
-- pre-trip submission flow made that a real sequence of events.
create or replace function sync_vehicle_status_from_inspection()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_current_status vehicle_status;
  v_new_status vehicle_status;
begin
  select status into v_current_status from vehicles where id = NEW.vehicle_id;
  if v_current_status is null or v_current_status = 'retired' then
    return NEW;
  end if;

  v_new_status := v_current_status;
  if NEW.status = 'flagged' then
    if v_current_status not in ('out_of_service', 'breakdown_reported', 'awaiting_repair', 'being_repaired', 'awaiting_parts', 'tow_required') then
      v_new_status := 'inspection_required';
    end if;
  elsif NEW.category = 'pre_trip' and v_current_status <> 'out_of_service' then
    v_new_status := 'in_use';
  elsif NEW.category = 'post_trip' and v_current_status <> 'out_of_service' then
    v_new_status := 'available';
  end if;

  perform set_config('app.vehicle_status_reason', 'Auto: ' || NEW.category || ' inspection ' || NEW.status, true);
  perform set_config('app.vehicle_mileage_source', 'inspection', true);

  update vehicles
  set status = v_new_status,
      last_inspection_date = current_date,
      current_odometer = case when NEW.odometer is not null then greatest(coalesce(current_odometer, 0), NEW.odometer) else current_odometer end,
      current_engine_hours = case when NEW.engine_hours is not null then greatest(coalesce(current_engine_hours, 0), NEW.engine_hours) else current_engine_hours end
  where id = NEW.vehicle_id;

  return NEW;
end;
$$;

-- submit_inspection ---------------------------------------------------------
-- The class of error for a critical failure blocking submission — the same
-- message-prefix pattern connect_driver_to_vehicle() uses for its
-- critical-defect block, so the client can detect it and offer the
-- supervisor-override path instead of a generic failure.

create or replace function submit_inspection(
  p_inspection_id uuid,
  p_signature_data text default null,
  p_gps_lat numeric default null,
  p_gps_lng numeric default null,
  p_device_submitted_at timestamptz default null,
  p_override_reason text default null
)
returns table (new_status inspection_status, override_applied boolean)
language plpgsql security definer set search_path = public
as $$
declare
  v_inspection inspections%rowtype;
  v_template inspection_templates%rowtype;
  v_caller_role user_role_code;
  v_is_privileged boolean;
  v_missing_required text;
  v_missing_photo text;
  v_has_gps boolean;
  v_photo_count integer;
  v_missing_slot text;
  v_has_critical_fail boolean;
  v_has_any_fail boolean;
  v_final_status inspection_status;
  -- The ten standardized walk-around photos every pre-trip inspection
  -- requires, independent of which checklist items pass or fail.
  v_required_slots text[] := array[
    'front', 'rear', 'driver_side', 'passenger_side', 'dashboard_mileage',
    'windshield', 'mirrors', 'tires', 'sweeper_equipment', 'existing_damage'
  ];
begin
  select * into v_inspection from inspections where id = p_inspection_id and deleted_at is null for update;
  if v_inspection.id is null then
    raise exception 'inspection not found';
  end if;
  if v_inspection.status <> 'in_progress' then
    raise exception 'this inspection has already been submitted';
  end if;

  v_caller_role := auth_user_role_in_company(v_inspection.company_id);
  v_is_privileged := v_caller_role in ('supervisor', 'company_admin');

  if not v_is_privileged and v_inspection.inspector_membership_id <> auth_current_membership_id(v_inspection.company_id) then
    raise exception 'not authorized to submit this inspection';
  end if;

  select * into v_template from inspection_templates where id = v_inspection.template_id;

  -- Completion: every *applicable* item needs a response — an item hidden
  -- by an unmet conditional-follow-up condition is never applicable. The
  -- template's completion_rule decides whether that means every item or
  -- only the ones marked required.
  select i.label into v_missing_required
  from inspection_template_items i
  left join inspection_responses r on r.template_item_id = i.id and r.inspection_id = p_inspection_id
  left join inspection_responses parent_r on parent_r.template_item_id = i.conditional_parent_item_id and parent_r.inspection_id = p_inspection_id
  where i.template_id = v_inspection.template_id
    and i.deleted_at is null
    and (v_template.completion_rule = 'all_items_required' or i.is_required)
    and r.id is null
    and (
      i.conditional_parent_item_id is null
      or (
        parent_r.id is not null
        and coalesce(parent_r.result::text, parent_r.text_value, parent_r.boolean_value::text) = i.conditional_trigger_value
      )
    )
  limit 1;

  if v_missing_required is not null then
    raise exception 'INCOMPLETE: "%" still needs a response', v_missing_required;
  end if;

  if v_template.requires_signature and p_signature_data is null and v_inspection.signature_data is null then
    raise exception 'INCOMPLETE: a signature is required to submit this inspection';
  end if;

  v_has_gps := coalesce(p_gps_lat, v_inspection.gps_lat) is not null and coalesce(p_gps_lng, v_inspection.gps_lng) is not null;
  if v_template.requires_gps and not v_has_gps then
    raise exception 'INCOMPLETE: GPS location is required to submit this inspection';
  end if;

  if v_template.requires_photos then
    select count(*) into v_photo_count from inspection_media where inspection_id = p_inspection_id and deleted_at is null;
    if v_photo_count = 0 then
      raise exception 'INCOMPLETE: at least one photo is required to submit this inspection';
    end if;
  end if;

  -- Per-item photo/video requirements, same applicability rule as above.
  select i.label into v_missing_photo
  from inspection_template_items i
  join inspection_responses r on r.template_item_id = i.id and r.inspection_id = p_inspection_id
  where i.template_id = v_inspection.template_id
    and i.deleted_at is null
    and (i.requires_photo or i.requires_video)
    and not exists (select 1 from inspection_media m where m.response_id = r.id and m.deleted_at is null)
  limit 1;

  if v_missing_photo is not null then
    raise exception 'INCOMPLETE: "%" requires a photo or video before submitting', v_missing_photo;
  end if;

  if v_inspection.category = 'pre_trip' then
    select slot into v_missing_slot
    from unnest(v_required_slots) as slot
    where not exists (
      select 1 from inspection_media m
      where m.inspection_id = p_inspection_id and m.photo_slot = slot and m.deleted_at is null
    )
    limit 1;

    if v_missing_slot is not null then
      raise exception 'INCOMPLETE: the standardized "%" photo is required', v_missing_slot;
    end if;
  end if;

  -- Critical-failure block: a response fails if it's an explicit 'fail' on
  -- a pass/fail/N/A item, or 'false' on a yes/no item — same rule
  -- sync_defect_and_status_from_response() uses. Severity is the response's
  -- own override if the inspector set one, else the item's default.
  select exists (
    select 1
    from inspection_responses r
    join inspection_template_items i on i.id = r.template_item_id
    where r.inspection_id = p_inspection_id
      and coalesce(r.severity, i.severity) = 'critical'
      and (
        (i.item_type = 'pass_fail_na' and r.result = 'fail')
        or (i.item_type = 'yes_no' and r.boolean_value = false)
      )
  ) into v_has_critical_fail;

  select exists (
    select 1
    from inspection_responses r
    join inspection_template_items i on i.id = r.template_item_id
    where r.inspection_id = p_inspection_id
      and (
        (i.item_type = 'pass_fail_na' and r.result = 'fail')
        or (i.item_type = 'yes_no' and r.boolean_value = false)
      )
  ) into v_has_any_fail;

  override_applied := false;
  if v_has_critical_fail then
    if p_override_reason is not null and length(trim(p_override_reason)) > 0 then
      if not v_is_privileged then
        raise exception 'only a supervisor or company administrator can override a critical failure';
      end if;
      override_applied := true;
    else
      raise exception 'CRITICAL_FAILURE_BLOCK: a critical item failed — a supervisor or company administrator must override this to allow the trip to start';
    end if;
  end if;

  v_final_status := case when v_has_any_fail then 'flagged' else 'submitted' end;

  update inspections
  set status = v_final_status,
      submitted_at = now(),
      device_submitted_at = coalesce(p_device_submitted_at, device_submitted_at),
      signature_data = coalesce(p_signature_data, signature_data),
      signed_at = case when p_signature_data is not null then now() else signed_at end,
      gps_lat = coalesce(p_gps_lat, gps_lat),
      gps_lng = coalesce(p_gps_lng, gps_lng),
      override_by = case when override_applied then auth.uid() else override_by end,
      override_reason = case when override_applied then p_override_reason else override_reason end
  where id = p_inspection_id;

  new_status := v_final_status;
  return next;
end;
$$;

grant execute on function submit_inspection(uuid, text, numeric, numeric, timestamptz, text) to authenticated;
