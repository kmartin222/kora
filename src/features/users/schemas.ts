import { z } from "zod";
import { CDL_STATUSES, ROLES, SHIFT_TYPES, TRAINING_STATUSES, VEHICLE_TYPES } from "@/types/domain";

export const generalInfoSchema = z.object({
  first_name: z.string().min(1, "First name is required"),
  middle_name: z.string().optional(),
  last_name: z.string().min(1, "Last name is required"),
  preferred_name: z.string().optional(),
  phone: z.string().optional(),
  preferred_language: z.string().min(1),
  timezone: z.string().min(1),
  // Admin-only fields — present in the schema so one form can validate both
  // modes; the UI disables these for a self-editing user, and RLS rejects a
  // self-write to employee_details regardless (see docs/RLS_MODEL.md).
  employee_number: z.string().optional(),
  job_title: z.string().optional(),
  hire_date: z.string().optional(),
  shift: z.enum(SHIFT_TYPES).optional(),
  supervisor_membership_id: z.string().optional(),
});
export type GeneralInfoValues = z.infer<typeof generalInfoSchema>;

export const emergencyContactSchema = z.object({
  emergency_contact_name: z.string().optional(),
  emergency_contact_phone: z.string().optional(),
  emergency_contact_relationship: z.string().optional(),
});
export type EmergencyContactValues = z.infer<typeof emergencyContactSchema>;

export const driverDetailsSchema = z.object({
  license_number: z.string().optional(),
  license_state: z.string().optional(),
  license_class: z.string().optional(),
  license_expires_on: z.string().optional(),
  cdl_status: z.enum(CDL_STATUSES),
  cdl_class: z.string().optional(),
  cdl_endorsements: z.string().optional(), // comma-separated in the form, split on save
  approved_vehicle_types: z.array(z.enum(VEHICLE_TYPES)),
  medical_cert_expires_on: z.string().optional(),
  training_status: z.enum(TRAINING_STATUSES),
  training_completed_at: z.string().optional(),
});
export type DriverDetailsValues = z.infer<typeof driverDetailsSchema>;

export const mechanicDetailsSchema = z.object({
  mechanic_employee_id: z.string().optional(),
  areas_of_expertise: z.string().optional(), // comma-separated in the form
  ase_certified: z.boolean(),
  on_call: z.boolean(),
  normal_work_schedule: z.string().optional(),
  assigned_service_vehicle_id: z.string().optional(),
});
export type MechanicDetailsValues = z.infer<typeof mechanicDetailsSchema>;

export const inviteEmployeeSchema = z.object({
  fullName: z.string().min(1, "Name is required"),
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
  role: z.enum(ROLES, { message: "Choose a role" }),
});
export type InviteEmployeeValues = z.infer<typeof inviteEmployeeSchema>;

export const createEmployeeSchema = inviteEmployeeSchema.extend({
  temporaryPassword: z.string().min(8, "At least 8 characters"),
});
export type CreateEmployeeValues = z.infer<typeof createEmployeeSchema>;

export const suspendMembershipSchema = z.object({
  reason: z.string().min(1, "A reason is required"),
});
export type SuspendMembershipValues = z.infer<typeof suspendMembershipSchema>;
