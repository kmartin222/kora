-- Fleet and vehicle-management system: expands vehicle_status into the full
-- operational lifecycle, adds the vehicle-record fields the fleet office
-- actually needs (plate, fuel/sweeper type, registration/insurance,
-- service-due tracking, photo, notes), and adds the RPCs that mediate the
-- two sensitive write paths this feature needs: manual status control
-- (set_vehicle_status) and the driver QR-scan connect workflow
-- (connect_driver_to_vehicle), including the supervisor-override case for an
-- unresolved critical defect. See docs/RLS_MODEL.md for the general pattern
-- these follow (SECURITY DEFINER RPC does its own auth check, bypassing RLS
-- deliberately rather than fighting it).

-- vehicle_status: expand from the 4-value placeholder to the full lifecycle -----

alter type vehicle_status rename to vehicle_status_old;

create type vehicle_status as enum (
  'available',
  'assigned',
  'in_use',
  'inspection_required',
  'maintenance_due',
  'out_of_service',
  'breakdown_reported',
  'awaiting_repair',
  'being_repaired',
  'awaiting_parts',
  'tow_required',
  'retired'
);

alter table vehicles alter column status drop default;
alter table vehicles alter column status type vehicle_status using (
  case status::text
    when 'active' then 'available'
    when 'in_shop' then 'being_repaired'
    when 'out_of_service' then 'out_of_service'
    when 'retired' then 'retired'
  end
)::vehicle_status;
alter table vehicles alter column status set default 'available';

alter table vehicle_status_history alter column previous_status type vehicle_status using (
  case previous_status::text
    when 'active' then 'available'
    when 'in_shop' then 'being_repaired'
    when 'out_of_service' then 'out_of_service'
    when 'retired' then 'retired'
  end
)::vehicle_status;
alter table vehicle_status_history alter column new_status type vehicle_status using (
  case new_status::text
    when 'active' then 'available'
    when 'in_shop' then 'being_repaired'
    when 'out_of_service' then 'out_of_service'
    when 'retired' then 'retired'
  end
)::vehicle_status;

drop type vehicle_status_old;

-- fuel_type / sweeper_type ---------------------------------------------------

create type fuel_type as enum ('diesel', 'gasoline', 'electric', 'hybrid', 'cng', 'propane', 'other');
create type sweeper_type as enum ('mechanical_broom', 'regenerative_air', 'vacuum', 'other');

-- vehicles: the rest of the record ------------------------------------------

alter table vehicles
  add column license_plate text,
  add column plate_state text,
  add column fuel_type fuel_type,
  add column sweeper_type sweeper_type,
  add column assigned_mechanic_membership_id uuid references user_company_memberships(id),
  add column registration_expiration date,
  add column insurance_expiration date,
  add column last_inspection_date date,
  add column last_service_date date,
  add column next_service_mileage integer check (next_service_mileage is null or next_service_mileage >= 0),
  add column next_service_engine_hours numeric(10, 1) check (next_service_engine_hours is null or next_service_engine_hours >= 0),
  add column next_service_date date,
  add column photo_url text,
  add column notes text;

create index vehicles_assigned_mechanic_idx on vehicles (assigned_mechanic_membership_id) where assigned_mechanic_membership_id is not null;
create index vehicles_registration_expiration_idx on vehicles (company_id, registration_expiration) where registration_expiration is not null;
create index vehicles_insurance_expiration_idx on vehicles (company_id, insurance_expiration) where insurance_expiration is not null;
create index vehicles_next_service_date_idx on vehicles (company_id, next_service_date) where next_service_date is not null;

comment on column vehicles.notes is 'Free-text notes for fleet office / mechanics. Not shown to drivers.';

-- vehicle_assignments: capture how a driver connected, and any override -----

alter table vehicle_assignments
  add column connected_via text not null default 'manual' check (connected_via in ('manual', 'qr_scan')),
  add column gps_lat numeric(9, 6),
  add column gps_lng numeric(9, 6),
  add column critical_defect_override_by uuid references user_profiles(id),
  add column critical_defect_override_reason text;

-- Connect events are sensitive enough to always show up in the audit log —
-- the existing trg_audit_* triggers cover updates/deletes on vehicles and a
-- handful of other tables but vehicle_assignments wasn't among them yet.
create trigger trg_audit_vehicle_assignments
  after insert or update on vehicle_assignments
  for each row execute function audit_log_trigger();

-- maintenance_schedules: track a due-by engine-hours mark the same way it
-- already tracks due-by-date and due-by-odometer, so "next service" can be
-- computed from real schedule data instead of manually re-entered.

alter table maintenance_schedules
  add column next_due_engine_hours numeric(10, 1) check (next_due_engine_hours is null or next_due_engine_hours >= 0),
  add column last_completed_engine_hours numeric(10, 1);

-- vehicle-media storage bucket ------------------------------------------------

insert into storage.buckets (id, name, public)
values ('vehicle-media', 'vehicle-media', false)
on conflict (id) do nothing;

create policy "company members can read vehicle media"
  on storage.objects for select to authenticated
  using (bucket_id = 'vehicle-media' and auth_user_in_company((storage.foldername(name))[1]::uuid));

create policy "mechanics and leadership can upload vehicle media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'vehicle-media'
    and auth_user_has_role((storage.foldername(name))[1]::uuid, array['mechanic', 'supervisor', 'company_admin']::user_role_code[])
  );

create policy "mechanics and leadership can replace vehicle media"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'vehicle-media'
    and auth_user_has_role((storage.foldername(name))[1]::uuid, array['mechanic', 'supervisor', 'company_admin']::user_role_code[])
  )
  with check (
    bucket_id = 'vehicle-media'
    and auth_user_has_role((storage.foldername(name))[1]::uuid, array['mechanic', 'supervisor', 'company_admin']::user_role_code[])
  );

create policy "mechanics and leadership can remove vehicle media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'vehicle-media'
    and auth_user_has_role((storage.foldername(name))[1]::uuid, array['mechanic', 'supervisor', 'company_admin']::user_role_code[])
  );

-- record_vehicle_status_change: now also captures a caller-supplied reason ---
-- Passed via a transaction-local GUC rather than a function argument so the
-- existing trigger signature (fired implicitly by any UPDATE on vehicles,
-- not just ones going through an RPC) doesn't need to change.

create or replace function record_vehicle_status_change()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_reason text := nullif(current_setting('app.vehicle_status_reason', true), '');
begin
  if NEW.status is distinct from OLD.status then
    insert into vehicle_status_history (company_id, vehicle_id, previous_status, new_status, reason, changed_by)
    values (NEW.company_id, NEW.id, OLD.status, NEW.status, v_reason, auth.uid());
  end if;
  return NEW;
end;
$$;

-- record_vehicle_odometer_change / record_vehicle_engine_hours_change: same
-- GUC trick for mileage_source, so an inspection- or maintenance-driven
-- reading is attributed correctly instead of always showing as 'manual'.

create or replace function record_vehicle_odometer_change()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_source mileage_source := coalesce(nullif(current_setting('app.vehicle_mileage_source', true), '')::mileage_source, 'manual');
begin
  if NEW.current_odometer is not null and NEW.current_odometer is distinct from OLD.current_odometer then
    insert into vehicle_mileage_history (company_id, vehicle_id, odometer, source, recorded_by)
    values (NEW.company_id, NEW.id, NEW.current_odometer, v_source, auth.uid());
  end if;
  return NEW;
end;
$$;

create or replace function record_vehicle_engine_hours_change()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_source mileage_source := coalesce(nullif(current_setting('app.vehicle_mileage_source', true), '')::mileage_source, 'manual');
begin
  if NEW.current_engine_hours is not null and NEW.current_engine_hours is distinct from OLD.current_engine_hours then
    insert into vehicle_engine_hour_history (company_id, vehicle_id, engine_hours, source, recorded_by)
    values (NEW.company_id, NEW.id, NEW.current_engine_hours, v_source, auth.uid());
  end if;
  return NEW;
end;
$$;

-- Auto-sync triggers: keep vehicle.status / last_inspection_date /
-- last_service_date / next_service_* honest as the operational tables
-- around it change, instead of relying on someone remembering to
-- hand-update the vehicle record too. Manual overrides always remain
-- available via set_vehicle_status() below.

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
    v_new_status := 'inspection_required';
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

create trigger trg_vehicle_status_from_inspection
  after update on inspections
  for each row
  when (NEW.status is distinct from OLD.status and NEW.status in ('submitted', 'flagged'))
  execute function sync_vehicle_status_from_inspection();

create or replace function sync_vehicle_status_from_breakdown()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  perform set_config('app.vehicle_status_reason', 'Auto: breakdown reported', true);
  update vehicles set status = 'breakdown_reported' where id = NEW.vehicle_id and status <> 'retired';
  return NEW;
end;
$$;

create trigger trg_vehicle_status_from_breakdown
  after insert on breakdown_reports
  for each row execute function sync_vehicle_status_from_breakdown();

create or replace function sync_vehicle_status_from_dispatch()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_vehicle_id uuid;
begin
  select vehicle_id into v_vehicle_id from breakdown_reports where id = NEW.breakdown_report_id;
  if v_vehicle_id is null then
    return NEW;
  end if;

  if NEW.outcome = 'tow_requested' then
    perform set_config('app.vehicle_status_reason', 'Auto: tow requested', true);
    update vehicles set status = 'tow_required' where id = v_vehicle_id and status <> 'retired';
  elsif NEW.outcome = 'mechanic_dispatched' then
    perform set_config('app.vehicle_status_reason', 'Auto: mechanic dispatched', true);
    update vehicles set status = 'awaiting_repair' where id = v_vehicle_id and status <> 'retired';
  end if;
  return NEW;
end;
$$;

create trigger trg_vehicle_status_from_dispatch
  after insert on dispatch_decisions
  for each row execute function sync_vehicle_status_from_dispatch();

create or replace function sync_vehicle_status_from_work_order()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if TG_OP = 'INSERT' or NEW.status is distinct from OLD.status then
    perform set_config('app.vehicle_status_reason', 'Auto: work order ' || NEW.status, true);
    if NEW.status = 'in_progress' then
      update vehicles set status = 'being_repaired' where id = NEW.vehicle_id and status <> 'retired';
    elsif NEW.status = 'on_hold' then
      update vehicles set status = 'awaiting_parts' where id = NEW.vehicle_id and status <> 'retired';
    elsif NEW.status = 'completed' then
      update vehicles
      set status = 'available', last_service_date = current_date
      where id = NEW.vehicle_id
        and status <> 'retired'
        and not exists (
          select 1 from work_orders wo2
          where wo2.vehicle_id = NEW.vehicle_id and wo2.id <> NEW.id
            and wo2.status not in ('completed', 'cancelled') and wo2.deleted_at is null
        )
        and not exists (
          select 1 from defect_reports dr
          where dr.vehicle_id = NEW.vehicle_id and dr.status in ('open', 'in_progress') and dr.deleted_at is null
        );
    end if;
  end if;
  return NEW;
end;
$$;

create trigger trg_vehicle_status_from_work_order
  after insert or update on work_orders
  for each row execute function sync_vehicle_status_from_work_order();

create or replace function sync_vehicle_and_schedule_from_maintenance_record()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  perform set_config('app.vehicle_mileage_source', 'work_order', true);

  update vehicles
  set last_service_date = NEW.performed_at::date,
      current_odometer = case when NEW.odometer is not null then greatest(coalesce(current_odometer, 0), NEW.odometer) else current_odometer end,
      current_engine_hours = case when NEW.engine_hours is not null then greatest(coalesce(current_engine_hours, 0), NEW.engine_hours) else current_engine_hours end
  where id = NEW.vehicle_id;

  if NEW.schedule_id is not null then
    update maintenance_schedules
    set last_completed_at = NEW.performed_at,
        last_completed_odometer = NEW.odometer,
        last_completed_engine_hours = NEW.engine_hours,
        next_due_at = case when interval_days is not null then (NEW.performed_at::date + interval_days) else next_due_at end,
        next_due_odometer = case when interval_miles is not null and NEW.odometer is not null then NEW.odometer + interval_miles else next_due_odometer end,
        next_due_engine_hours = case when interval_engine_hours is not null and NEW.engine_hours is not null then NEW.engine_hours + interval_engine_hours else next_due_engine_hours end
    where id = NEW.schedule_id;
  end if;

  return NEW;
end;
$$;

create trigger trg_sync_vehicle_from_maintenance_record
  after insert on maintenance_records
  for each row execute function sync_vehicle_and_schedule_from_maintenance_record();

-- Keeps vehicles.next_service_{date,mileage,engine_hours} as the soonest due
-- mark across all of that vehicle's active schedules. Fires both when a
-- schedule is edited directly and when the maintenance-record trigger above
-- advances one after work is completed.

create or replace function sync_vehicle_next_service()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_vehicle_id uuid := coalesce(NEW.vehicle_id, OLD.vehicle_id);
begin
  update vehicles
  set next_service_date = (
        select min(next_due_at) from maintenance_schedules
        where vehicle_id = v_vehicle_id and is_active and deleted_at is null
      ),
      next_service_mileage = (
        select min(next_due_odometer) from maintenance_schedules
        where vehicle_id = v_vehicle_id and is_active and deleted_at is null
      ),
      next_service_engine_hours = (
        select min(next_due_engine_hours) from maintenance_schedules
        where vehicle_id = v_vehicle_id and is_active and deleted_at is null
      )
  where id = v_vehicle_id;
  return coalesce(NEW, OLD);
end;
$$;

create trigger trg_sync_vehicle_next_service
  after insert or update on maintenance_schedules
  for each row execute function sync_vehicle_next_service();

-- set_vehicle_status ----------------------------------------------------------
-- The one path for a manual status change (the "vehicle status controls"
-- page). Role-gated to the people who'd actually make that call day to day;
-- setting status to 'available'/'out_of_service'/'retired' also closes out
-- any open assignment, since none of those states make sense with a driver
-- still connected.

create or replace function set_vehicle_status(p_vehicle_id uuid, p_new_status vehicle_status, p_reason text default null)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_company_id uuid;
begin
  select company_id into v_company_id from vehicles where id = p_vehicle_id and deleted_at is null for update;
  if v_company_id is null then
    raise exception 'vehicle not found';
  end if;
  if not auth_user_has_role(v_company_id, array['mechanic', 'dispatcher', 'supervisor', 'company_admin']::user_role_code[]) then
    raise exception 'not authorized to change vehicle status';
  end if;

  perform set_config('app.vehicle_status_reason', coalesce(p_reason, ''), true);
  update vehicles set status = p_new_status where id = p_vehicle_id;

  if p_new_status in ('available', 'out_of_service', 'retired') then
    update vehicle_assignments
    set end_date = current_date
    where vehicle_id = p_vehicle_id and end_date is null and deleted_at is null;
  end if;
end;
$$;

grant execute on function set_vehicle_status(uuid, vehicle_status, text) to authenticated;

-- regenerate_vehicle_qr ---------------------------------------------------
-- Deactivates the current active code (if any) and issues a new one — used
-- by the "print a new QR sticker" action when a sticker is lost/damaged, or
-- to invalidate one that's known to be compromised.

create or replace function regenerate_vehicle_qr(p_vehicle_id uuid)
returns table (qr_id uuid, code text)
language plpgsql security definer set search_path = public
as $$
declare
  v_company_id uuid;
begin
  select company_id into v_company_id from vehicles where id = p_vehicle_id and deleted_at is null;
  if v_company_id is null then
    raise exception 'vehicle not found';
  end if;
  if not auth_user_has_role(v_company_id, array['supervisor', 'company_admin']::user_role_code[]) then
    raise exception 'not authorized to manage QR codes for this company';
  end if;

  update vehicle_qr_codes set is_active = false
  where vehicle_id = p_vehicle_id and is_active and deleted_at is null;

  insert into vehicle_qr_codes (company_id, vehicle_id, code)
  values (v_company_id, p_vehicle_id, generate_invitation_code())
  returning id, vehicle_qr_codes.code into qr_id, code;

  return next;
end;
$$;

grant execute on function regenerate_vehicle_qr(uuid) to authenticated;

-- connect_driver_to_vehicle ---------------------------------------------------
-- The write side of the QR-scan workflow. Deliberately re-derives the
-- driver from the caller's own membership (never trusts a client-supplied
-- driver id) unless the caller is dispatch/leadership connecting someone
-- else. Implements every check the workflow spec calls for: availability,
-- out-of-service, and the critical-defect override (leadership only, and
-- only with a reason — see docs/RLS_MODEL.md for why this mirrors the
-- membership-lifecycle RPC pattern rather than a plain client-side UPDATE).

create or replace function connect_driver_to_vehicle(
  p_vehicle_id uuid,
  p_gps_lat numeric default null,
  p_gps_lng numeric default null,
  p_connected_via text default 'qr_scan',
  p_override_reason text default null,
  p_driver_membership_id uuid default null
)
returns table (assignment_id uuid, new_status vehicle_status, requires_pre_trip_inspection boolean, override_applied boolean)
language plpgsql security definer set search_path = public
as $$
declare
  v_company_id uuid;
  v_status vehicle_status;
  v_caller_role user_role_code;
  v_driver_membership_id uuid;
  v_has_critical boolean;
  v_existing_assignment_id uuid;
begin
  select company_id, status into v_company_id, v_status from vehicles where id = p_vehicle_id and deleted_at is null for update;
  if v_company_id is null then
    raise exception 'vehicle not found';
  end if;

  v_caller_role := auth_user_role_in_company(v_company_id);
  if v_caller_role is null then
    raise exception 'not authorized for this company';
  end if;

  if v_caller_role = 'driver' then
    v_driver_membership_id := auth_current_membership_id(v_company_id);
  elsif v_caller_role in ('dispatcher', 'supervisor', 'company_admin') then
    v_driver_membership_id := coalesce(p_driver_membership_id, auth_current_membership_id(v_company_id));
    if not exists (
      select 1 from user_company_memberships m
      join user_roles r on r.id = m.role_id
      where m.id = v_driver_membership_id and m.company_id = v_company_id and m.status = 'active' and r.code = 'driver'
    ) then
      raise exception 'target membership is not an active driver in this company';
    end if;
  else
    raise exception 'only drivers, dispatchers, supervisors, or company administrators can connect a vehicle';
  end if;

  if v_status = 'retired' then
    raise exception 'vehicle is retired and cannot be assigned';
  end if;
  if v_status = 'out_of_service' then
    raise exception 'vehicle is out of service and cannot be assigned';
  end if;

  if v_status <> 'available' then
    -- Idempotent re-scan: the same driver reconnecting to a vehicle already
    -- connected to them (e.g. phone restarted mid-shift) is not an error.
    select id into v_existing_assignment_id
    from vehicle_assignments
    where vehicle_id = p_vehicle_id and driver_membership_id = v_driver_membership_id
      and end_date is null and deleted_at is null
    limit 1;

    if v_existing_assignment_id is not null and v_status in ('assigned', 'in_use') then
      assignment_id := v_existing_assignment_id;
      new_status := v_status;
      requires_pre_trip_inspection := (v_status = 'assigned');
      override_applied := false;
      return next;
      return;
    end if;

    raise exception 'vehicle is not currently available (status: %)', v_status;
  end if;

  v_has_critical := exists (
    select 1 from defect_reports
    where vehicle_id = p_vehicle_id and severity = 'critical' and status in ('open', 'in_progress') and deleted_at is null
  );

  if v_has_critical then
    if p_override_reason is not null and length(trim(p_override_reason)) > 0 then
      if v_caller_role not in ('supervisor', 'company_admin') then
        raise exception 'only a supervisor or company administrator can override an unresolved critical defect';
      end if;
    else
      raise exception 'CRITICAL_DEFECT_BLOCK: vehicle has an unresolved critical safety defect and cannot be assigned without a supervisor override';
    end if;
  end if;

  update vehicle_assignments set end_date = current_date
  where vehicle_id = p_vehicle_id and end_date is null and deleted_at is null;
  update vehicle_assignments set end_date = current_date
  where driver_membership_id = v_driver_membership_id and end_date is null and deleted_at is null;

  insert into vehicle_assignments (
    company_id, vehicle_id, driver_membership_id, start_date,
    connected_via, gps_lat, gps_lng,
    critical_defect_override_by, critical_defect_override_reason
  )
  values (
    v_company_id, p_vehicle_id, v_driver_membership_id, current_date,
    coalesce(p_connected_via, 'qr_scan'), p_gps_lat, p_gps_lng,
    case when v_has_critical then auth.uid() else null end,
    case when v_has_critical then p_override_reason else null end
  )
  returning id into assignment_id;

  perform set_config('app.vehicle_status_reason', 'Driver connected via ' || coalesce(p_connected_via, 'qr_scan'), true);
  update vehicles set status = 'assigned' where id = p_vehicle_id;

  new_status := 'assigned';
  requires_pre_trip_inspection := true;
  override_applied := v_has_critical;
  return next;
end;
$$;

grant execute on function connect_driver_to_vehicle(uuid, numeric, numeric, text, text, uuid) to authenticated;
