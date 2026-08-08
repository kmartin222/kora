-- audit_log_trigger -----------------------------------------------------
-- Generic AFTER trigger that writes one audit_logs row per INSERT/UPDATE/
-- DELETE on whatever table it's attached to. SECURITY DEFINER so it can
-- always write to audit_logs regardless of the acting user's own RLS grants
-- on that table (there are none for direct client inserts — see
-- 20260101000016_rls_policies.sql).

create or replace function audit_log_trigger()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_company_id uuid;
  v_actor uuid := auth.uid();
  v_actor_role user_role_code;
  v_row_id uuid;
begin
  if TG_OP = 'DELETE' then
    v_company_id := OLD.company_id;
    v_row_id := OLD.id;
  else
    v_company_id := NEW.company_id;
    v_row_id := NEW.id;
  end if;

  if v_actor is not null and v_company_id is not null then
    select r.code into v_actor_role
    from user_company_memberships m
    join user_roles r on r.id = m.role_id
    where m.user_id = v_actor and m.company_id = v_company_id and m.status = 'active'
    limit 1;
  end if;

  insert into audit_logs (company_id, actor_id, actor_role, action, entity_type, entity_id, before, after)
  values (
    v_company_id,
    v_actor,
    v_actor_role,
    TG_OP,
    TG_TABLE_NAME,
    v_row_id,
    case when TG_OP in ('UPDATE', 'DELETE') then to_jsonb(OLD) else null end,
    case when TG_OP in ('INSERT', 'UPDATE') then to_jsonb(NEW) else null end
  );

  return coalesce(NEW, OLD);
end;
$$;

-- Attached to the tables where a change is sensitive enough to always want a
-- record of who did what — role/status changes, dispatch and damage
-- decisions, work order lifecycle, and platform-admin grants. Not attached
-- to every table (e.g. inspection_responses) to keep the log signal-to-noise
-- usable; those are still fully visible through their own tables' history.
create trigger trg_audit_user_company_memberships
  after insert or update or delete on user_company_memberships
  for each row execute function audit_log_trigger();

create trigger trg_audit_vehicles
  after update or delete on vehicles
  for each row execute function audit_log_trigger();

create trigger trg_audit_damage_reports
  after insert or update on damage_reports
  for each row execute function audit_log_trigger();

create trigger trg_audit_dispatch_decisions
  after insert or update on dispatch_decisions
  for each row execute function audit_log_trigger();

create trigger trg_audit_work_orders
  after insert or update on work_orders
  for each row execute function audit_log_trigger();

create trigger trg_audit_breakdown_reports
  after insert or update on breakdown_reports
  for each row execute function audit_log_trigger();

create trigger trg_audit_employee_invitations
  after insert or update on employee_invitations
  for each row execute function audit_log_trigger();

create trigger trg_audit_company_invitation_codes
  after insert or update on company_invitation_codes
  for each row execute function audit_log_trigger();

create trigger trg_audit_ai_damage_reviews
  after update on ai_damage_reviews
  for each row execute function audit_log_trigger();

-- platform_admins gets its own lightweight trigger (its rows have no
-- company_id, so the generic function's per-company actor-role lookup
-- doesn't apply, but the grant/revoke itself is exactly what needs auditing).
create or replace function audit_platform_admin_change()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into audit_logs (company_id, actor_id, action, entity_type, entity_id, before, after)
  values (
    null,
    auth.uid(),
    TG_OP,
    'platform_admins',
    coalesce(NEW.id, OLD.id),
    case when TG_OP in ('UPDATE', 'DELETE') then to_jsonb(OLD) else null end,
    case when TG_OP in ('INSERT', 'UPDATE') then to_jsonb(NEW) else null end
  );
  return coalesce(NEW, OLD);
end;
$$;

create trigger trg_audit_platform_admins
  after insert or update or delete on platform_admins
  for each row execute function audit_platform_admin_change();

-- Vehicle status / mileage / engine-hour history --------------------------
-- These three history tables are populated exclusively here, in a
-- SECURITY DEFINER trigger, never by a direct client insert.

create or replace function record_vehicle_status_change()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if NEW.status is distinct from OLD.status then
    insert into vehicle_status_history (company_id, vehicle_id, previous_status, new_status, changed_by)
    values (NEW.company_id, NEW.id, OLD.status, NEW.status, auth.uid());
  end if;
  return NEW;
end;
$$;

create trigger trg_vehicle_status_history
  after update on vehicles
  for each row execute function record_vehicle_status_change();

create or replace function record_vehicle_odometer_change()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if NEW.current_odometer is not null and NEW.current_odometer is distinct from OLD.current_odometer then
    insert into vehicle_mileage_history (company_id, vehicle_id, odometer, source, recorded_by)
    values (NEW.company_id, NEW.id, NEW.current_odometer, 'manual', auth.uid());
  end if;
  return NEW;
end;
$$;

create trigger trg_vehicle_mileage_history
  after update on vehicles
  for each row execute function record_vehicle_odometer_change();

create or replace function record_vehicle_engine_hours_change()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if NEW.current_engine_hours is not null and NEW.current_engine_hours is distinct from OLD.current_engine_hours then
    insert into vehicle_engine_hour_history (company_id, vehicle_id, engine_hours, source, recorded_by)
    values (NEW.company_id, NEW.id, NEW.current_engine_hours, 'manual', auth.uid());
  end if;
  return NEW;
end;
$$;

create trigger trg_vehicle_engine_hour_history
  after update on vehicles
  for each row execute function record_vehicle_engine_hours_change();
