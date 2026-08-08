/** The ten standardized walk-around photos every pre-trip inspection
 * requires, independent of which checklist items pass or fail — enforced
 * server-side in submit_inspection() (supabase/migrations/
 * 20260101000024_pretrip_workflow.sql) via inspection_media.photo_slot. */
export const STANDARD_PHOTO_SLOTS = [
  { key: "front", label: "Front" },
  { key: "rear", label: "Rear" },
  { key: "driver_side", label: "Driver Side" },
  { key: "passenger_side", label: "Passenger Side" },
  { key: "dashboard_mileage", label: "Dashboard & Mileage" },
  { key: "windshield", label: "Windshield" },
  { key: "mirrors", label: "Mirrors" },
  { key: "tires", label: "Tires" },
  { key: "sweeper_equipment", label: "Sweeper Equipment" },
  { key: "existing_damage", label: "Existing Damage" },
] as const;

export type PhotoSlotKey = (typeof STANDARD_PHOTO_SLOTS)[number]["key"];

/** Labels for the three checklist items the wizard gives their own
 * dedicated step instead of rendering generically — see the "Dashboard &
 * Levels" section of the seeded Driver Pre-Trip Inspection template. */
export const STARTING_MILEAGE_LABEL = "Starting mileage";
export const STARTING_ENGINE_HOURS_LABEL = "Starting engine hours";
export const FUEL_LEVEL_LABEL = "Fuel level";
