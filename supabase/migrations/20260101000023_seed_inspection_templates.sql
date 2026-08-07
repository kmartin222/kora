-- Replaces the three bare-bones platform-default checklists 000019 seeded
-- (back when inspection_templates/_items had only their original columns)
-- with three fully authored templates using the richer fields
-- 20260101000022 added: sections, instructions, per-item severity, a
-- conditional follow-up question, an auto-defect item, an
-- out-of-service-triggering item, and template-level policy fields.
--
-- Three separate templates — driver pre-trip, driver post-trip, and the
-- mechanic morning inspection are never combined into one checklist, per
-- the architecture plan and the RLS split between driver- and
-- mechanic-only categories.

delete from inspection_templates
where company_id is null and category in ('pre_trip', 'post_trip', 'mechanical') and name like 'Standard %';

-- Driver Pre-Trip Inspection --------------------------------------------

with tpl as (
  insert into inspection_templates (
    company_id, category, name, description, version, is_active, effective_date,
    completion_rule, requires_signature, requires_gps, requires_photos, requires_video,
    allow_supervisor_override, supervisor_override_rules
  )
  values (
    null, 'pre_trip', 'Driver Pre-Trip Inspection',
    'Required before a driver begins a shift or route.', 1, true, current_date,
    'required_items_only', true, true, true, false,
    true, 'A supervisor may allow a driver to proceed with a documented deficiency that is not an immediate safety risk; the override and its reason are recorded in the audit log.'
  )
  returning id
)
insert into inspection_template_items (
  template_id, section, label, instructions, item_type, sort_order, is_required,
  requires_photo, severity, auto_creates_defect, triggers_out_of_service
)
select tpl.id, item.section, item.label, item.instructions, item.item_type::template_item_type, item.sort_order, true,
       item.requires_photo, item.severity::severity_level, item.auto_creates_defect, item.triggers_out_of_service
from tpl, (values
  ('Exterior', 'Lights, signals & reflectors', 'Walk around the vehicle and confirm every light and reflector works.', 'pass_fail_na', 1, false, 'medium', false, false),
  ('Exterior', 'Tires, wheels & lug nuts', 'Check tread depth, inflation, and that no lug nuts are missing.', 'pass_fail_na', 2, false, 'high', false, false),
  ('Exterior', 'Leaks under the vehicle', 'Look under the vehicle for fresh fluid on the ground before moving it.', 'pass_fail_na', 3, true, 'critical', true, true),
  ('Cab & Controls', 'Service & parking brakes', 'Test brake pedal feel and confirm the parking brake holds.', 'pass_fail_na', 4, false, 'critical', true, true),
  ('Cab & Controls', 'Steering & mirrors', null, 'pass_fail_na', 5, false, 'high', false, false),
  ('Cab & Controls', 'Horn & backup alarm', null, 'pass_fail_na', 6, false, 'medium', false, false),
  ('Sweeper Equipment', 'Sweeper brooms & gutter brooms', 'Check for excessive wear or missing bristles.', 'pass_fail_na', 7, false, 'medium', false, false),
  ('Sweeper Equipment', 'Water tank & spray nozzles', null, 'pass_fail_na', 8, false, 'low', false, false),
  ('Safety Equipment', 'Fire extinguisher & warning triangles', 'Confirm both are present, charged, and not expired.', 'yes_no', 9, false, 'medium', false, false),
  ('Safety Equipment', 'Current odometer reading', 'Enter the odometer reading shown on the dash.', 'numeric', 10, false, 'low', false, false)
) as item(section, label, instructions, item_type, sort_order, requires_photo, severity, auto_creates_defect, triggers_out_of_service);

-- Conditional follow-up: only shown when the parent item fails. Sort order
-- is deliberately past the last top-level item — a conditional item's
-- effective position in the checklist comes from its parent
-- (conditional_parent_item_id), not from a slot among the top-level items.
insert into inspection_template_items (template_id, section, label, instructions, item_type, sort_order, is_required, conditional_parent_item_id, conditional_trigger_value)
select parent.template_id, 'Exterior', 'Describe the leak location and fluid type', 'Help the mechanic triage before the vehicle is towed in.', 'text', 11, true, parent.id, 'fail'
from inspection_template_items parent
join inspection_templates t on t.id = parent.template_id
where t.name = 'Driver Pre-Trip Inspection' and t.is_active and parent.label = 'Leaks under the vehicle';

-- Driver Post-Trip Inspection ---------------------------------------------

with tpl as (
  insert into inspection_templates (
    company_id, category, name, description, version, is_active, effective_date,
    completion_rule, requires_signature, requires_gps, requires_photos, requires_video,
    allow_supervisor_override, supervisor_override_rules
  )
  values (
    null, 'post_trip', 'Driver Post-Trip Inspection',
    'Completed at the end of a shift or route to flag anything needing attention before the vehicle''s next use.',
    1, true, current_date,
    'required_items_only', true, true, true, false,
    true, 'A supervisor may allow a driver to end their shift with a documented deficiency that is not an immediate safety risk.'
  )
  returning id
)
insert into inspection_template_items (
  template_id, section, label, instructions, item_type, sort_order, is_required,
  requires_photo, severity, auto_creates_defect, triggers_out_of_service
)
select tpl.id, item.section, item.label, item.instructions, item.item_type::template_item_type, item.sort_order, true,
       item.requires_photo, item.severity::severity_level, item.auto_creates_defect, item.triggers_out_of_service
from tpl, (values
  ('Exterior', 'Body & panel damage', 'Photograph any new dents, scrapes, or cracked glass.', 'pass_fail_na', 1, true, 'medium', true, false),
  ('Sweeper Equipment', 'Sweeper hopper condition', null, 'pass_fail_na', 2, false, 'low', false, false),
  ('Sweeper Equipment', 'Brooms & wear pattern', null, 'pass_fail_na', 3, false, 'medium', false, false),
  ('Exterior', 'Tires & wheels', null, 'pass_fail_na', 4, false, 'high', false, false),
  ('Exterior', 'Lights & signals', null, 'pass_fail_na', 5, false, 'medium', false, false),
  ('Cab & Controls', 'Fluid leaks', 'Check under the vehicle one more time before parking it for the night.', 'pass_fail_na', 6, true, 'critical', true, true),
  ('Cab & Controls', 'Cab interior & seatbelt', null, 'pass_fail_na', 7, false, 'low', false, false),
  ('Cab & Controls', 'Fuel / DEF level', 'Enter the remaining fuel or DEF level as a percentage.', 'numeric', 8, false, 'low', false, false),
  ('Incident Reporting', 'Any incidents today?', 'Include near-misses, not just collisions.', 'yes_no', 9, false, 'medium', false, false)
) as item(section, label, instructions, item_type, sort_order, requires_photo, severity, auto_creates_defect, triggers_out_of_service);

-- Conditional follow-up: only shown when the parent item is answered "yes".
insert into inspection_template_items (template_id, section, label, instructions, item_type, sort_order, is_required, conditional_parent_item_id, conditional_trigger_value)
select parent.template_id, 'Incident Reporting', 'Describe the incident', 'What happened, where, and was anyone or anything else involved?', 'text', 10, true, parent.id, 'true'
from inspection_template_items parent
join inspection_templates t on t.id = parent.template_id
where t.name = 'Driver Post-Trip Inspection' and t.is_active and parent.label = 'Any incidents today?';
-- (sort_order 10 here is safe — the post-trip template's top-level items only span 1-9.)

-- Mechanic Morning Inspection -----------------------------------------------
-- Deliberately its own template — never combined with the driver checklists
-- above. Performed by a certified mechanic in the shop before vehicles are
-- released for the day.

with tpl as (
  insert into inspection_templates (
    company_id, category, name, description, version, is_active, effective_date,
    completion_rule, requires_signature, requires_gps, requires_photos, requires_video,
    allow_supervisor_override, supervisor_override_rules
  )
  values (
    null, 'mechanical', 'Mechanic Morning Inspection',
    'Daily shop-floor mechanical check performed by a certified mechanic before vehicles are released for the day.',
    1, true, current_date,
    'all_items_required', true, false, true, true,
    true, 'A supervisor may authorize continued service pending parts arrival for a non-critical hydraulic or electrical finding.'
  )
  returning id
)
insert into inspection_template_items (
  template_id, section, label, instructions, item_type, sort_order, is_required,
  requires_photo, requires_video, severity, auto_creates_defect, triggers_out_of_service
)
select tpl.id, item.section, item.label, item.instructions, item.item_type::template_item_type, item.sort_order, true,
       item.requires_photo, item.requires_video, item.severity::severity_level, item.auto_creates_defect, item.triggers_out_of_service
from tpl, (values
  ('Brakes & Suspension', 'Brake system', 'Inspect pads, rotors/drums, lines, and chamber pushrod travel.', 'pass_fail_na', 1, false, false, 'critical', true, true),
  ('Brakes & Suspension', 'Suspension & steering', null, 'pass_fail_na', 2, false, false, 'high', false, false),
  ('Hydraulics & Electrical', 'Hydraulic system', 'Check hose condition, fittings, and reservoir level.', 'pass_fail_na', 3, true, false, 'high', true, false),
  ('Hydraulics & Electrical', 'Electrical system', null, 'pass_fail_na', 4, false, false, 'medium', false, false),
  ('Engine & Drivetrain', 'Engine & drivetrain', null, 'pass_fail_na', 5, false, false, 'high', false, false),
  ('Engine & Drivetrain', 'Sweeper mechanism', null, 'pass_fail_na', 6, false, false, 'medium', false, false),
  ('Engine & Drivetrain', 'Exhaust & emissions', null, 'pass_fail_na', 7, false, false, 'low', false, false),
  ('Body & Structure', 'Frame & body', 'Record a short walk-around video if any frame damage or corrosion is found.', 'pass_fail_na', 8, false, true, 'medium', false, false)
) as item(section, label, instructions, item_type, sort_order, requires_photo, requires_video, severity, auto_creates_defect, triggers_out_of_service);
