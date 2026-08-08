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
-- The full walk-around checklist the driver pre-trip workflow drives:
-- exterior, cab, sweeper equipment, fluids/sounds, dashboard & levels
-- (where "Starting mileage" / "Starting engine hours" / "Fuel level" get
-- their own dedicated wizard steps but are still real, reviewable checklist
-- items), and cleanliness/required equipment.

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
  -- Exterior
  ('Exterior', 'Exterior condition', 'Look for new dents, scrapes, or paint damage.', 'pass_fail_na', 1, false, 'low', false, false),
  ('Exterior', 'Existing body damage', 'Compare against the damage reviewed at the start of this inspection.', 'pass_fail_na', 2, true, 'low', false, false),
  ('Exterior', 'Windshield', 'Check for cracks, chips, or anything obstructing the driver''s view.', 'pass_fail_na', 3, false, 'high', false, false),
  ('Exterior', 'Windows', null, 'pass_fail_na', 4, false, 'low', false, false),
  ('Exterior', 'Mirrors', 'Confirm both mirrors are present, unbroken, and properly adjusted.', 'pass_fail_na', 5, false, 'medium', false, false),
  ('Exterior', 'Headlights', null, 'pass_fail_na', 6, false, 'high', false, false),
  ('Exterior', 'Brake lights', null, 'pass_fail_na', 7, false, 'critical', true, true),
  ('Exterior', 'Turn signals', null, 'pass_fail_na', 8, false, 'high', false, false),
  ('Exterior', 'Hazard lights', null, 'pass_fail_na', 9, false, 'medium', false, false),
  ('Exterior', 'Warning lights', 'Confirm the amber warning beacon is working.', 'pass_fail_na', 10, false, 'medium', false, false),
  ('Exterior', 'Visible tire condition', 'Check tread depth, sidewall damage, and inflation.', 'pass_fail_na', 11, true, 'critical', true, true),
  ('Exterior', 'Wheels', 'Check for missing or loose lug nuts and visible rim damage.', 'pass_fail_na', 12, false, 'high', false, false),
  ('Exterior', 'License plate', 'Confirm the plate is present, legible, and current.', 'pass_fail_na', 13, false, 'low', false, false),
  ('Exterior', 'Backup alarm', null, 'pass_fail_na', 14, false, 'critical', true, false),
  ('Exterior', 'Horn', null, 'pass_fail_na', 15, false, 'high', false, false),
  -- Cab
  ('Cab', 'Seat belt', 'Check for fraying, proper latching, and retraction.', 'pass_fail_na', 16, false, 'critical', true, false),
  ('Cab', 'Cab condition', 'Seats, gauges, and controls in working order.', 'pass_fail_na', 17, false, 'low', false, false),
  ('Cab', 'Cameras', 'Confirm all onboard cameras power on and record.', 'pass_fail_na', 18, false, 'medium', false, false),
  -- Sweeper Equipment
  ('Sweeper Equipment', 'Sweeper brushes', 'Check bristle wear and attachment.', 'pass_fail_na', 19, false, 'medium', false, false),
  ('Sweeper Equipment', 'Sweeper hoses', 'Check for cracks, leaks, or loose fittings.', 'pass_fail_na', 20, false, 'medium', true, false),
  ('Sweeper Equipment', 'Water system', 'Check spray nozzles and tank level.', 'pass_fail_na', 21, false, 'low', false, false),
  -- Fluids & Sounds
  ('Fluids & Sounds', 'Visible fluid leaks', 'Look under the vehicle for fresh fluid on the ground before moving it.', 'pass_fail_na', 22, true, 'critical', true, true),
  ('Fluids & Sounds', 'Unusual sounds', 'Listen for grinding, knocking, or squealing during a brief idle.', 'pass_fail_na', 23, false, 'medium', false, false),
  -- Dashboard & Levels
  ('Dashboard & Levels', 'Dashboard indicators', 'Note any illuminated warning or check-engine lights.', 'pass_fail_na', 24, false, 'high', false, false),
  ('Dashboard & Levels', 'Fuel level', 'Enter the fuel level as a percentage (0-100).', 'numeric', 25, false, 'low', false, false),
  ('Dashboard & Levels', 'DEF level', 'Enter the DEF level as a percentage (0-100).', 'numeric', 26, false, 'low', false, false),
  ('Dashboard & Levels', 'Starting mileage', 'Enter the odometer reading shown on the dash.', 'numeric', 27, false, 'low', false, false),
  ('Dashboard & Levels', 'Starting engine hours', 'Enter the engine hours reading shown on the dash.', 'numeric', 28, false, 'low', false, false),
  -- Cleanliness & Equipment
  ('Cleanliness & Equipment', 'Cleanliness', null, 'pass_fail_na', 29, false, 'low', false, false),
  ('Cleanliness & Equipment', 'Safety equipment', 'Confirm the fire extinguisher and warning triangles are present, charged, and not expired.', 'yes_no', 30, false, 'medium', false, false),
  ('Cleanliness & Equipment', 'Required equipment', 'Confirm required paperwork, tools, and PPE are on board.', 'pass_fail_na', 31, false, 'medium', false, false)
) as item(section, label, instructions, item_type, sort_order, requires_photo, severity, auto_creates_defect, triggers_out_of_service);

-- Conditional follow-up: only shown when "Visible fluid leaks" fails. Sort
-- order is deliberately past the last top-level item — a conditional
-- item's effective position in the checklist comes from its parent
-- (conditional_parent_item_id), not from a slot among the top-level items.
insert into inspection_template_items (template_id, section, label, instructions, item_type, sort_order, is_required, conditional_parent_item_id, conditional_trigger_value)
select parent.template_id, 'Fluids & Sounds', 'Describe the leak location and fluid type', 'Help the mechanic triage before the vehicle is towed in.', 'text', 32, true, parent.id, 'fail'
from inspection_template_items parent
join inspection_templates t on t.id = parent.template_id
where t.name = 'Driver Pre-Trip Inspection' and t.is_active and parent.label = 'Visible fluid leaks';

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
