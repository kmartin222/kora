-- Reference data required for the app to function in any environment
-- (platform role catalog, its permission matrix, and the global-default
-- checklists every company gets automatically). Demo/dev-only data — the
-- sample company, its users, and its vehicles — lives in supabase/seed.sql
-- instead, per Supabase convention (that file is never applied to a
-- production project).

insert into user_roles (code, name, description) values
  ('driver', 'Driver', 'Performs pre-trip and post-trip vehicle inspections and reports breakdowns.'),
  ('mechanic', 'Mechanic', 'Performs mechanical inspections and repair work.'),
  ('dispatcher', 'Dispatcher', 'Reviews breakdown reports and dispatches mechanics or roadside service.'),
  ('supervisor', 'Fleet Manager', 'Oversees fleet status, damage reviews, and compliance reporting.'),
  ('company_admin', 'Company Administrator', 'Manages company settings, users, vehicles, and templates.'),
  ('super_admin', 'Platform Administrator', 'Reserved label for platform-level accounts — see platform_admins.');

-- Mirrors src/lib/permissions/matrix.ts CAPABILITIES. Keep the two in sync;
-- the client matrix is the UX-gating mirror of this table, not the source
-- of truth (Postgres RLS is).
insert into role_permissions (role_id, permission_code)
select r.id, p.permission_code
from user_roles r
join (values
  ('driver', 'submit_driver_inspection'),
  ('driver', 'file_breakdown_report'),
  ('mechanic', 'submit_mechanical_inspection'),
  ('mechanic', 'manage_work_orders'),
  ('supervisor', 'manage_work_orders'),
  ('company_admin', 'manage_work_orders'),
  ('dispatcher', 'view_breakdown_queue'),
  ('supervisor', 'view_breakdown_queue'),
  ('company_admin', 'view_breakdown_queue'),
  ('dispatcher', 'dispatch_mechanic'),
  ('supervisor', 'dispatch_mechanic'),
  ('company_admin', 'dispatch_mechanic'),
  ('supervisor', 'decide_damage_review'),
  ('company_admin', 'decide_damage_review'),
  ('supervisor', 'view_fleet_overview'),
  ('company_admin', 'view_fleet_overview'),
  ('company_admin', 'manage_users'),
  ('company_admin', 'manage_vehicles'),
  ('supervisor', 'manage_vehicles'),
  ('company_admin', 'manage_inspection_templates'),
  ('supervisor', 'view_audit_log'),
  ('company_admin', 'view_audit_log'),
  ('company_admin', 'manage_company_settings'),
  ('super_admin', 'manage_platform')
) as p(role_code, permission_code) on p.role_code = r.code::text;

-- Global default inspection templates -----------------------------------

with tpl as (
  insert into inspection_templates (company_id, category, name, version)
  values (null, 'pre_trip', 'Standard Pre-Trip Inspection', 1)
  returning id
)
insert into inspection_template_items (template_id, label, item_type, sort_order, is_required, requires_photo)
select tpl.id, item.label, 'pass_fail_na', item.sort_order, true, item.requires_photo
from tpl, (values
  ('Lights, signals & reflectors', 1, false),
  ('Tires, wheels & lug nuts', 2, false),
  ('Service & parking brakes', 3, false),
  ('Steering & mirrors', 4, false),
  ('Engine fluid levels & belts', 5, false),
  ('Sweeper brooms & gutter brooms', 6, false),
  ('Water tank & spray nozzles', 7, false),
  ('Horn & backup alarm', 8, false),
  ('Fire extinguisher & warning triangles', 9, false),
  ('Leaks under the vehicle', 10, true)
) as item(label, sort_order, requires_photo);

with tpl as (
  insert into inspection_templates (company_id, category, name, version)
  values (null, 'post_trip', 'Standard Post-Trip Inspection', 1)
  returning id
)
insert into inspection_template_items (template_id, label, item_type, sort_order, is_required, requires_photo)
select tpl.id, item.label, 'pass_fail_na', item.sort_order, true, item.requires_photo
from tpl, (values
  ('Body & panel damage', 1, true),
  ('Sweeper hopper condition', 2, false),
  ('Brooms & wear pattern', 3, false),
  ('Tires & wheels', 4, false),
  ('Lights & signals', 5, false),
  ('Fluid leaks', 6, true),
  ('Cab interior & seatbelt', 7, false),
  ('Fuel / DEF level', 8, false)
) as item(label, sort_order, requires_photo);

with tpl as (
  insert into inspection_templates (company_id, category, name, version)
  values (null, 'mechanical', 'Standard Mechanical Inspection', 1)
  returning id
)
insert into inspection_template_items (template_id, label, item_type, sort_order, is_required, requires_photo)
select tpl.id, item.label, 'pass_fail_na', item.sort_order, true, false
from tpl, (values
  ('Brake system', 1),
  ('Suspension & steering', 2),
  ('Hydraulic system', 3),
  ('Electrical system', 4),
  ('Engine & drivetrain', 5),
  ('Sweeper mechanism', 6),
  ('Exhaust & emissions', 7),
  ('Frame & body', 8)
) as item(label, sort_order);

-- Global default maintenance types ----------------------------------------

insert into maintenance_types (company_id, name, description, default_interval_miles, default_interval_days) values
  (null, 'Oil & Filter Change', 'Engine oil and filter replacement.', 5000, 90),
  (null, 'Annual DOT Inspection', 'Federally required annual safety inspection.', null, 365),
  (null, 'Brake Service', 'Brake pad/shoe inspection and replacement as needed.', 15000, null),
  (null, 'Sweeper Broom Replacement', 'Gutter and main broom wear replacement.', null, 60),
  (null, 'Tire Rotation & Inspection', null, 8000, null);
