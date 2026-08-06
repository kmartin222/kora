import { z } from "zod";
import { FUEL_TYPES, SWEEPER_TYPES, VEHICLE_STATUSES, VEHICLE_TYPES } from "@/types/domain";

// Kept as a validated string (not `.transform()`-ed to a number) so the
// inferred type matches what react-hook-form actually stores for a text
// input — a zod transform changes z.infer's *output* type, which then
// mismatches useForm<T>'s single type parameter (the *input*/field-value
// shape) against zodResolver, exactly the kind of subtle type error this
// project's generated-types work has already had to debug once (see
// supabase/local-dev/emit_types.mjs). String -> number conversion happens
// once, explicitly, in toVehicleInput() (features/vehicles/api/vehicles.ts).
const optionalNumericString = z
  .string()
  .optional()
  .refine((v) => !v || v.trim() === "" || !Number.isNaN(Number(v)), "Enter a valid number");

export const vehicleSchema = z.object({
  unit_number: z.string().min(1, "Fleet number is required"),
  vin: z.string().optional(),
  license_plate: z.string().optional(),
  plate_state: z.string().optional(),
  make: z.string().optional(),
  model: z.string().optional(),
  year: optionalNumericString,
  vehicle_type: z.enum(VEHICLE_TYPES, { message: "Choose a vehicle type" }),
  sweeper_type: z.enum(SWEEPER_TYPES).optional(),
  fuel_type: z.enum(FUEL_TYPES).optional(),
  home_location_id: z.string().optional(),
  assigned_mechanic_membership_id: z.string().optional(),
  current_odometer: optionalNumericString,
  current_engine_hours: optionalNumericString,
  in_service_date: z.string().optional(),
  registration_expiration: z.string().optional(),
  insurance_expiration: z.string().optional(),
  next_service_mileage: optionalNumericString,
  next_service_engine_hours: optionalNumericString,
  next_service_date: z.string().optional(),
  notes: z.string().optional(),
});
export type VehicleFormValues = z.infer<typeof vehicleSchema>;

export const vehicleStatusChangeSchema = z.object({
  status: z.enum(VEHICLE_STATUSES, { message: "Choose a status" }),
  reason: z.string().optional(),
});
export type VehicleStatusChangeValues = z.infer<typeof vehicleStatusChangeSchema>;

export const criticalDefectOverrideSchema = z.object({
  reason: z.string().min(10, "Explain why it's safe to override (at least 10 characters)"),
});
export type CriticalDefectOverrideValues = z.infer<typeof criticalDefectOverrideSchema>;
