// The mechanic readiness checklist template — deliberately a completely
// separate checklist from the driver pre-trip template (which lives in
// Postgres, see supabase/migrations/20260101000023_seed_inspection_templates.sql).
// Mechanics check mechanical, fluid, equipment, safety, and
// service-readiness conditions; drivers check visual and basic operational
// conditions. The two must never be conflated.

let order = 1;
function item(itemId, label, overrides = {}) {
  return {
    itemId,
    label,
    itemType: "pass_fail_restricted_na",
    isRequired: true,
    requiresPhoto: false,
    severity: "medium",
    autoCreatesDefect: false,
    autoCreatesWorkOrder: false,
    triggersOutOfService: false,
    triggersRestricted: false,
    order: order++,
    ...overrides,
  };
}

export function buildMechanicReadinessTemplate() {
  order = 1;
  return {
    name: "Mechanic Readiness Inspection",
    category: "mechanic_readiness",
    companyId: null,
    version: 1,
    isActive: true,
    sections: [
      {
        key: "fluids_and_leaks",
        label: "Fluids and Leaks",
        order: 1,
        items: [
          item("engine_oil", "Engine oil", { severity: "high", autoCreatesDefect: true }),
          item("coolant", "Coolant", { severity: "high", autoCreatesDefect: true }),
          item("hydraulic_fluid", "Hydraulic fluid", { severity: "high", autoCreatesDefect: true }),
          item("transmission_fluid", "Transmission fluid", { severity: "medium" }),
          item("def_level", "DEF (if applicable)", { severity: "medium" }),
          item("visible_leaks", "Visible leaks", { severity: "high", requiresPhoto: true, autoCreatesDefect: true }),
        ],
      },
      {
        key: "engine_and_electrical",
        label: "Engine and Electrical",
        order: 2,
        items: [
          item("battery", "Battery", { severity: "medium" }),
          item("battery_connections", "Battery connections", { severity: "medium" }),
          item("belts", "Belts", { severity: "medium" }),
          item("hoses", "Hoses", { severity: "medium" }),
          item("dashboard_warning_indicators", "Dashboard warning indicators", { severity: "high" }),
        ],
      },
      {
        key: "brakes_tires_wheels",
        label: "Brakes, Tires, and Wheels",
        order: 3,
        items: [
          item("brakes", "Brakes", { severity: "critical", requiresPhoto: true, autoCreatesDefect: true, triggersOutOfService: true }),
          item("parking_brake", "Parking brake", { severity: "critical", autoCreatesDefect: true, triggersOutOfService: true }),
          item("tires", "Tires", { severity: "critical", requiresPhoto: true, autoCreatesDefect: true, triggersOutOfService: true }),
          item("wheels", "Wheels", { severity: "critical", requiresPhoto: true, autoCreatesDefect: true, triggersOutOfService: true }),
        ],
      },
      {
        key: "lights_and_safety_equipment",
        label: "Lights and Safety Equipment",
        order: 4,
        items: [
          item("headlights", "Headlights", { severity: "high", triggersRestricted: true }),
          item("brake_lights", "Brake lights", { severity: "critical", autoCreatesDefect: true, triggersOutOfService: true }),
          item("turn_signals", "Turn signals", { severity: "high", triggersRestricted: true }),
          item("hazard_lights", "Hazard lights", { severity: "medium" }),
          item("warning_lights", "Warning lights", { severity: "medium" }),
          item("backup_alarm", "Backup alarm", { severity: "critical", autoCreatesDefect: true, triggersOutOfService: true }),
          item("horn", "Horn", { severity: "high", autoCreatesDefect: true }),
          item("cameras", "Cameras", { severity: "low" }),
          item("safety_systems", "Safety systems", { severity: "critical", autoCreatesDefect: true, triggersOutOfService: true }),
        ],
      },
      {
        key: "hydraulic_and_sweeper_systems",
        label: "Hydraulic and Sweeper Systems",
        order: 5,
        items: [
          item("sweeper_system", "Sweeper system", { severity: "high", autoCreatesWorkOrder: true }),
          item("brushes", "Brushes", { severity: "medium" }),
          item("brush_wear", "Brush wear", { severity: "medium" }),
          item("hydraulic_system", "Hydraulic system", { severity: "high", autoCreatesDefect: true }),
        ],
      },
      {
        key: "water_and_vacuum_systems",
        label: "Water and Vacuum Systems",
        order: 6,
        items: [
          item("water_pump", "Water pump", { severity: "medium" }),
          item("water_system", "Water system", { severity: "low" }),
          item("vacuum_system", "Vacuum system", { severity: "medium" }),
          item("suction_hoses", "Suction hoses", { severity: "low" }),
        ],
      },
      {
        key: "scheduled_maintenance",
        label: "Scheduled Maintenance",
        order: 7,
        items: [item("scheduled_maintenance", "Scheduled maintenance", { severity: "medium", autoCreatesWorkOrder: true })],
      },
      {
        key: "final_mechanical_readiness",
        label: "Final Mechanical Readiness",
        order: 8,
        items: [item("general_mechanical_readiness", "General mechanical readiness", { severity: "critical", triggersRestricted: true })],
      },
    ],
  };
}
