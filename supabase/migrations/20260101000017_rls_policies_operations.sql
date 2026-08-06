-- Row Level Security, part 2: fleet, inspection, maintenance, and
-- notification tables. Same pattern as part 1 — see docs/RLS_MODEL.md.

-- vehicles / vehicle_qr_codes / vehicle_assignments ------------------------

grant select, insert, update on vehicles to authenticated;
grant select, insert, update on vehicle_qr_codes to authenticated;
grant select, insert, update on vehicle_assignments to authenticated;

alter table vehicles enable row level security;
alter table vehicle_qr_codes enable row level security;
alter table vehicle_assignments enable row level security;

create policy vehicles_select on vehicles for select to authenticated using (auth_user_in_company(company_id));
create policy vehicles_insert on vehicles for insert to authenticated
  with check (auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]));
create policy vehicles_update on vehicles for update to authenticated
  using (auth_user_has_role(company_id, array['mechanic', 'supervisor', 'company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['mechanic', 'supervisor', 'company_admin']::user_role_code[]));

create policy vehicle_qr_codes_select on vehicle_qr_codes for select to authenticated using (auth_user_in_company(company_id));
create policy vehicle_qr_codes_write on vehicle_qr_codes for insert to authenticated
  with check (auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]));
create policy vehicle_qr_codes_update on vehicle_qr_codes for update to authenticated
  using (auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]));

create policy vehicle_assignments_select on vehicle_assignments for select to authenticated using (auth_user_in_company(company_id));
create policy vehicle_assignments_write on vehicle_assignments for insert to authenticated
  with check (auth_user_has_role(company_id, array['dispatcher', 'supervisor', 'company_admin']::user_role_code[]));
create policy vehicle_assignments_update on vehicle_assignments for update to authenticated
  using (auth_user_has_role(company_id, array['dispatcher', 'supervisor', 'company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['dispatcher', 'supervisor', 'company_admin']::user_role_code[]));

-- vehicle_status_history / mileage / engine-hour history -------------------
-- Read-only from the client; populated exclusively by the triggers in
-- 20260101000015_triggers.sql.

grant select on vehicle_status_history to authenticated;
grant select on vehicle_mileage_history to authenticated;
grant select on vehicle_engine_hour_history to authenticated;

alter table vehicle_status_history enable row level security;
alter table vehicle_mileage_history enable row level security;
alter table vehicle_engine_hour_history enable row level security;

create policy vehicle_status_history_select on vehicle_status_history for select to authenticated using (auth_user_in_company(company_id));
create policy vehicle_mileage_history_select on vehicle_mileage_history for select to authenticated using (auth_user_in_company(company_id));
create policy vehicle_engine_hour_history_select on vehicle_engine_hour_history for select to authenticated using (auth_user_in_company(company_id));

-- trips ---------------------------------------------------------------------

grant select, insert, update on trips to authenticated;
alter table trips enable row level security;

create policy trips_select on trips for select to authenticated
  using (
    auth_user_has_role(company_id, array['dispatcher', 'supervisor', 'mechanic', 'company_admin']::user_role_code[])
    or driver_membership_id = auth_current_membership_id(company_id)
  );
create policy trips_insert on trips for insert to authenticated
  with check (
    driver_membership_id = auth_current_membership_id(company_id)
    or auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
  );
create policy trips_update on trips for update to authenticated
  using (
    driver_membership_id = auth_current_membership_id(company_id)
    or auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
  )
  with check (
    driver_membership_id = auth_current_membership_id(company_id)
    or auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
  );

-- inspection_templates / inspection_template_items --------------------------

grant select, insert, update on inspection_templates to authenticated;
grant select, insert, update on inspection_template_items to authenticated;

alter table inspection_templates enable row level security;
alter table inspection_template_items enable row level security;

create policy inspection_templates_select on inspection_templates for select to authenticated
  using (company_id is null or auth_user_in_company(company_id));
create policy inspection_templates_write on inspection_templates for insert to authenticated
  with check (
    is_platform_super_admin()
    or (company_id is not null and auth_user_has_role(company_id, array['company_admin']::user_role_code[]))
  );
create policy inspection_templates_update on inspection_templates for update to authenticated
  using (
    is_platform_super_admin()
    or (company_id is not null and auth_user_has_role(company_id, array['company_admin']::user_role_code[]))
  )
  with check (
    is_platform_super_admin()
    or (company_id is not null and auth_user_has_role(company_id, array['company_admin']::user_role_code[]))
  );

create policy inspection_template_items_select on inspection_template_items for select to authenticated
  using (company_id is null or auth_user_in_company(company_id));
create policy inspection_template_items_write on inspection_template_items for insert to authenticated
  with check (
    is_platform_super_admin()
    or (company_id is not null and auth_user_has_role(company_id, array['company_admin']::user_role_code[]))
  );
create policy inspection_template_items_update on inspection_template_items for update to authenticated
  using (
    is_platform_super_admin()
    or (company_id is not null and auth_user_has_role(company_id, array['company_admin']::user_role_code[]))
  )
  with check (
    is_platform_super_admin()
    or (company_id is not null and auth_user_has_role(company_id, array['company_admin']::user_role_code[]))
  );

-- inspections / inspection_responses / inspection_media ---------------------

grant select, insert, update on inspections to authenticated;
grant select, insert, update on inspection_responses to authenticated;
grant select, insert, update on inspection_media to authenticated;

alter table inspections enable row level security;
alter table inspection_responses enable row level security;
alter table inspection_media enable row level security;

create policy inspections_select on inspections for select to authenticated using (auth_user_in_company(company_id));

create policy inspections_insert on inspections for insert to authenticated
  with check (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or (
      inspector_membership_id = auth_current_membership_id(company_id)
      and (
        (category in ('pre_trip', 'post_trip') and auth_user_has_role(company_id, array['driver']::user_role_code[]))
        or (category = 'mechanical' and auth_user_has_role(company_id, array['mechanic']::user_role_code[]))
      )
    )
  );

create policy inspections_update on inspections for update to authenticated
  using (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or (inspector_membership_id = auth_current_membership_id(company_id) and status = 'in_progress')
  )
  with check (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or inspector_membership_id = auth_current_membership_id(company_id)
  );

create policy inspection_responses_select on inspection_responses for select to authenticated using (auth_user_in_company(company_id));

create policy inspection_responses_insert on inspection_responses for insert to authenticated
  with check (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or exists (
      select 1 from inspections i
      where i.id = inspection_id
        and i.inspector_membership_id = auth_current_membership_id(company_id)
        and i.status = 'in_progress'
    )
  );

create policy inspection_responses_update on inspection_responses for update to authenticated
  using (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or exists (
      select 1 from inspections i
      where i.id = inspection_id
        and i.inspector_membership_id = auth_current_membership_id(company_id)
        and i.status = 'in_progress'
    )
  )
  with check (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or exists (
      select 1 from inspections i
      where i.id = inspection_id
        and i.inspector_membership_id = auth_current_membership_id(company_id)
        and i.status = 'in_progress'
    )
  );

create policy inspection_media_select on inspection_media for select to authenticated using (auth_user_in_company(company_id));

create policy inspection_media_insert on inspection_media for insert to authenticated
  with check (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or exists (
      select 1 from inspections i
      where i.id = inspection_id and i.inspector_membership_id = auth_current_membership_id(company_id)
    )
  );

-- Soft-delete only (deleted_at), and only by leadership — media is treated
-- as evidence, not something a reporter can quietly take back.
create policy inspection_media_update on inspection_media for update to authenticated
  using (auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]));

-- defect_reports / breakdown_reports / damage_reports / dispatch_decisions / service_calls

grant select, insert, update on defect_reports to authenticated;
grant select, insert, update on breakdown_reports to authenticated;
grant select, insert, update on damage_reports to authenticated;
grant select, insert, update on dispatch_decisions to authenticated;
grant select, insert, update on service_calls to authenticated;

alter table defect_reports enable row level security;
alter table breakdown_reports enable row level security;
alter table damage_reports enable row level security;
alter table dispatch_decisions enable row level security;
alter table service_calls enable row level security;

create policy defect_reports_select on defect_reports for select to authenticated using (auth_user_in_company(company_id));
create policy defect_reports_insert on defect_reports for insert to authenticated
  with check (
    reported_by = auth.uid()
    and auth_user_has_role(company_id, array['driver', 'mechanic', 'supervisor', 'company_admin']::user_role_code[])
  );
create policy defect_reports_update on defect_reports for update to authenticated
  using (auth_user_has_role(company_id, array['mechanic', 'supervisor', 'company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['mechanic', 'supervisor', 'company_admin']::user_role_code[]));

create policy breakdown_reports_select on breakdown_reports for select to authenticated using (auth_user_in_company(company_id));
create policy breakdown_reports_insert on breakdown_reports for insert to authenticated
  with check (
    driver_membership_id = auth_current_membership_id(company_id)
    and auth_user_has_role(company_id, array['driver']::user_role_code[])
  );
-- Deliberately no `driver` in this list: a driver can file a breakdown but
-- can never change its status themselves — dispatch is the office's call.
create policy breakdown_reports_update on breakdown_reports for update to authenticated
  using (auth_user_has_role(company_id, array['dispatcher', 'supervisor', 'company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['dispatcher', 'supervisor', 'company_admin']::user_role_code[]));

create policy damage_reports_select on damage_reports for select to authenticated using (auth_user_in_company(company_id));
create policy damage_reports_insert on damage_reports for insert to authenticated
  with check (
    reported_by = auth.uid()
    and auth_user_has_role(company_id, array['driver', 'mechanic', 'supervisor', 'company_admin']::user_role_code[])
  );
-- Only leadership can set/change a damage decision — never the reporter.
create policy damage_reports_update on damage_reports for update to authenticated
  using (auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]));

create policy dispatch_decisions_select on dispatch_decisions for select to authenticated using (auth_user_in_company(company_id));
create policy dispatch_decisions_write on dispatch_decisions for insert to authenticated
  with check (auth_user_has_role(company_id, array['dispatcher', 'supervisor', 'company_admin']::user_role_code[]));
create policy dispatch_decisions_update on dispatch_decisions for update to authenticated
  using (auth_user_has_role(company_id, array['dispatcher', 'supervisor', 'company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['dispatcher', 'supervisor', 'company_admin']::user_role_code[]));

create policy service_calls_select on service_calls for select to authenticated using (auth_user_in_company(company_id));
create policy service_calls_write on service_calls for insert to authenticated
  with check (auth_user_has_role(company_id, array['dispatcher', 'supervisor', 'company_admin']::user_role_code[]));
create policy service_calls_update on service_calls for update to authenticated
  using (auth_user_has_role(company_id, array['dispatcher', 'supervisor', 'company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['dispatcher', 'supervisor', 'company_admin']::user_role_code[]));

-- maintenance_types / maintenance_schedules / maintenance_records / work_orders / work_order_labor / work_order_parts

grant select, insert, update on maintenance_types to authenticated;
grant select, insert, update on maintenance_schedules to authenticated;
grant select, insert, update on maintenance_records to authenticated;
grant select, insert, update on work_orders to authenticated;
grant select, insert, update on work_order_labor to authenticated;
grant select, insert, update on work_order_parts to authenticated;

alter table maintenance_types enable row level security;
alter table maintenance_schedules enable row level security;
alter table maintenance_records enable row level security;
alter table work_orders enable row level security;
alter table work_order_labor enable row level security;
alter table work_order_parts enable row level security;

create policy maintenance_types_select on maintenance_types for select to authenticated
  using (company_id is null or auth_user_in_company(company_id));
create policy maintenance_types_write on maintenance_types for insert to authenticated
  with check (
    is_platform_super_admin()
    or (company_id is not null and auth_user_has_role(company_id, array['company_admin']::user_role_code[]))
  );
create policy maintenance_types_update on maintenance_types for update to authenticated
  using (
    is_platform_super_admin()
    or (company_id is not null and auth_user_has_role(company_id, array['company_admin']::user_role_code[]))
  )
  with check (
    is_platform_super_admin()
    or (company_id is not null and auth_user_has_role(company_id, array['company_admin']::user_role_code[]))
  );

create policy maintenance_schedules_select on maintenance_schedules for select to authenticated using (auth_user_in_company(company_id));
create policy maintenance_schedules_write on maintenance_schedules for insert to authenticated
  with check (auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]));
create policy maintenance_schedules_update on maintenance_schedules for update to authenticated
  using (auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]));

create policy maintenance_records_select on maintenance_records for select to authenticated using (auth_user_in_company(company_id));
create policy maintenance_records_write on maintenance_records for insert to authenticated
  with check (auth_user_has_role(company_id, array['mechanic', 'supervisor', 'company_admin']::user_role_code[]));
create policy maintenance_records_update on maintenance_records for update to authenticated
  using (auth_user_has_role(company_id, array['mechanic', 'supervisor', 'company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['mechanic', 'supervisor', 'company_admin']::user_role_code[]));

create policy work_orders_select on work_orders for select to authenticated using (auth_user_in_company(company_id));
create policy work_orders_insert on work_orders for insert to authenticated
  with check (auth_user_has_role(company_id, array['mechanic', 'supervisor', 'company_admin']::user_role_code[]));
create policy work_orders_update on work_orders for update to authenticated
  using (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or assigned_mechanic_membership_id = auth_current_membership_id(company_id)
    or (status = 'open' and auth_user_has_role(company_id, array['mechanic']::user_role_code[]))
  )
  with check (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or assigned_mechanic_membership_id = auth_current_membership_id(company_id)
    or (status = 'open' and auth_user_has_role(company_id, array['mechanic']::user_role_code[]))
  );

create policy work_order_labor_select on work_order_labor for select to authenticated using (auth_user_in_company(company_id));
create policy work_order_labor_write on work_order_labor for insert to authenticated
  with check (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or (
      mechanic_membership_id = auth_current_membership_id(company_id)
      and exists (
        select 1 from work_orders wo
        where wo.id = work_order_id and wo.assigned_mechanic_membership_id = auth_current_membership_id(company_id)
      )
    )
  );
create policy work_order_labor_update on work_order_labor for update to authenticated
  using (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or mechanic_membership_id = auth_current_membership_id(company_id)
  )
  with check (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or mechanic_membership_id = auth_current_membership_id(company_id)
  );

create policy work_order_parts_select on work_order_parts for select to authenticated using (auth_user_in_company(company_id));
create policy work_order_parts_write on work_order_parts for insert to authenticated
  with check (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or exists (
      select 1 from work_orders wo
      where wo.id = work_order_id and wo.assigned_mechanic_membership_id = auth_current_membership_id(company_id)
    )
  );
create policy work_order_parts_update on work_order_parts for update to authenticated
  using (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or exists (
      select 1 from work_orders wo
      where wo.id = work_order_id and wo.assigned_mechanic_membership_id = auth_current_membership_id(company_id)
    )
  )
  with check (
    auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
    or exists (
      select 1 from work_orders wo
      where wo.id = work_order_id and wo.assigned_mechanic_membership_id = auth_current_membership_id(company_id)
    )
  );

-- notifications / notification_preferences -----------------------------
-- Strictly private to the recipient. No INSERT policy for `authenticated` —
-- notifications are written by application/Edge Function code using the
-- service role.

grant select, update on notifications to authenticated;
grant select, insert, update on notification_preferences to authenticated;

alter table notifications enable row level security;
alter table notification_preferences enable row level security;

create policy notifications_select on notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_update on notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy notification_preferences_select on notification_preferences for select to authenticated
  using (user_id = auth.uid() and auth_user_in_company(company_id));
create policy notification_preferences_write on notification_preferences for insert to authenticated
  with check (user_id = auth.uid() and auth_user_in_company(company_id));
create policy notification_preferences_update on notification_preferences for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- comments / attachments -----------------------------------------------

grant select, insert, update on comments to authenticated;
grant select, insert, update on attachments to authenticated;

alter table comments enable row level security;
alter table attachments enable row level security;

create policy comments_select on comments for select to authenticated using (auth_user_in_company(company_id));
create policy comments_insert on comments for insert to authenticated
  with check (author_id = auth.uid() and auth_user_in_company(company_id));
create policy comments_update on comments for update to authenticated
  using (
    author_id = auth.uid()
    or auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
  )
  with check (
    author_id = auth.uid()
    or auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
  );

create policy attachments_select on attachments for select to authenticated using (auth_user_in_company(company_id));
create policy attachments_insert on attachments for insert to authenticated
  with check (uploaded_by = auth.uid() and auth_user_in_company(company_id));
create policy attachments_update on attachments for update to authenticated
  using (
    uploaded_by = auth.uid()
    or auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
  )
  with check (
    uploaded_by = auth.uid()
    or auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[])
  );

-- audit_logs ------------------------------------------------------------
-- Read-only, and only for leadership. No write policy for any role —
-- rows are created exclusively by audit_log_trigger() (SECURITY DEFINER).

grant select on audit_logs to authenticated;
alter table audit_logs enable row level security;

create policy audit_logs_select on audit_logs for select to authenticated
  using (
    is_platform_super_admin()
    or (company_id is not null and auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]))
  );

-- ai_damage_reviews / ai_damage_findings -------------------------------------
-- No INSERT policy for `authenticated` on either table — v1 ships the schema
-- only (architecture plan §16); a future AI pipeline would write through the
-- service role from an Edge Function, never a direct client insert.

grant select, update on ai_damage_reviews to authenticated;
grant select, update on ai_damage_findings to authenticated;

alter table ai_damage_reviews enable row level security;
alter table ai_damage_findings enable row level security;

create policy ai_damage_reviews_select on ai_damage_reviews for select to authenticated using (auth_user_in_company(company_id));
create policy ai_damage_reviews_update on ai_damage_reviews for update to authenticated
  using (auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]));

create policy ai_damage_findings_select on ai_damage_findings for select to authenticated using (auth_user_in_company(company_id));
create policy ai_damage_findings_update on ai_damage_findings for update to authenticated
  using (auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]))
  with check (auth_user_has_role(company_id, array['supervisor', 'company_admin']::user_role_code[]));
