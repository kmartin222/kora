import { z } from "zod";
import {
  INSPECTION_CATEGORIES,
  INSPECTION_COMPLETION_RULES,
  ROLES,
  SEVERITIES,
  TEMPLATE_ITEM_TYPES,
  VEHICLE_TYPES,
} from "@/types/domain";

export const templateSchema = z
  .object({
    name: z.string().min(1, "Template name is required"),
    description: z.string().optional(),
    category: z.enum(INSPECTION_CATEGORIES, { message: "Choose an inspection type" }),
    custom_type_label: z.string().optional(),
    vehicle_type: z.enum(VEHICLE_TYPES).optional(),
    performed_by_role: z.enum(ROLES).optional(),
    effective_date: z.string().min(1, "Effective date is required"),
    completion_rule: z.enum(INSPECTION_COMPLETION_RULES),
    requires_signature: z.boolean(),
    requires_gps: z.boolean(),
    requires_photos: z.boolean(),
    requires_video: z.boolean(),
    allow_supervisor_override: z.boolean(),
    supervisor_override_rules: z.string().optional(),
    is_active: z.boolean(),
  })
  .refine((v) => v.category !== "custom" || !!v.performed_by_role, {
    message: "Choose which role performs this custom inspection",
    path: ["performed_by_role"],
  });
export type TemplateFormValues = z.infer<typeof templateSchema>;

export const templateItemSchema = z
  .object({
    section: z.string().optional(),
    label: z.string().min(1, "Item label is required"),
    instructions: z.string().optional(),
    item_type: z.enum(TEMPLATE_ITEM_TYPES, { message: "Choose a response type" }),
    is_required: z.boolean(),
    requires_photo: z.boolean(),
    requires_video: z.boolean(),
    severity: z.enum(SEVERITIES),
    auto_creates_defect: z.boolean(),
    triggers_out_of_service: z.boolean(),
    conditional_parent_item_id: z.string().optional(),
    conditional_trigger_value: z.string().optional(),
  })
  .refine((v) => !v.conditional_parent_item_id || !!v.conditional_trigger_value, {
    message: "Choose the answer that reveals this follow-up question",
    path: ["conditional_trigger_value"],
  });
export type TemplateItemFormValues = z.infer<typeof templateItemSchema>;
