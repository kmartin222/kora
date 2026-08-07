import { supabase } from "@/lib/supabase/client";
import type { InspectionTemplate, InspectionTemplateItem } from "@/types/database";
import type { InspectionCategory, InspectionCompletionRule, Role, Severity, TemplateItemType, VehicleType } from "@/types/domain";

/** Every template visible to a company: the platform defaults
 * (company_id is null) plus the company's own. Grouped by family_id
 * client-side (see groupByFamily below) so the list can show one row per
 * logical template with its version history collapsed. */
export async function fetchTemplates(companyId: string): Promise<InspectionTemplate[]> {
  const { data, error } = await supabase
    .from("inspection_templates")
    .select("*")
    .or(`company_id.is.null,company_id.eq.${companyId}`)
    .is("deleted_at", null)
    .order("category")
    .order("version", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export interface TemplateFamily {
  familyId: string;
  current: InspectionTemplate;
  versions: InspectionTemplate[];
}

/** One row per family_id — the active version (falling back to the newest
 * if somehow none is active) plus the full version list for history. */
export function groupTemplatesByFamily(templates: InspectionTemplate[]): TemplateFamily[] {
  const byFamily = new Map<string, InspectionTemplate[]>();
  for (const t of templates) {
    const list = byFamily.get(t.family_id) ?? [];
    list.push(t);
    byFamily.set(t.family_id, list);
  }
  return Array.from(byFamily.entries()).map(([familyId, versions]) => {
    const sorted = [...versions].sort((a, b) => b.version - a.version);
    const current = sorted.find((v) => v.is_active) ?? sorted[0];
    return { familyId, current, versions: sorted };
  });
}

export async function fetchTemplateDetail(templateId: string): Promise<InspectionTemplate | null> {
  const { data, error } = await supabase.from("inspection_templates").select("*").eq("id", templateId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchTemplateFamilyVersions(familyId: string): Promise<InspectionTemplate[]> {
  const { data, error } = await supabase
    .from("inspection_templates")
    .select("*")
    .eq("family_id", familyId)
    .is("deleted_at", null)
    .order("version", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchTemplateItems(templateId: string): Promise<InspectionTemplateItem[]> {
  const { data, error } = await supabase
    .from("inspection_template_items")
    .select("*")
    .eq("template_id", templateId)
    .is("deleted_at", null)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export interface TemplateInput {
  company_id: string;
  category: InspectionCategory;
  name: string;
  description?: string | null;
  vehicle_type?: VehicleType | null;
  effective_date?: string;
  completion_rule?: InspectionCompletionRule;
  requires_signature?: boolean;
  requires_gps?: boolean;
  requires_photos?: boolean;
  requires_video?: boolean;
  allow_supervisor_override?: boolean;
  supervisor_override_rules?: string | null;
  performed_by_role?: Role | null;
  custom_type_label?: string | null;
  is_active?: boolean;
}

export async function createTemplate(input: TemplateInput): Promise<InspectionTemplate> {
  const { data, error } = await supabase.from("inspection_templates").insert(input).select("*").single();
  if (error) throw error;
  return data;
}

export async function updateTemplate(templateId: string, patch: Partial<TemplateInput>): Promise<void> {
  const { error } = await supabase.from("inspection_templates").update(patch).eq("id", templateId);
  if (error) throw error;
}

/** Clones this template + all its items into a new, higher-versioned row in
 * the same family (see create_template_version() in
 * supabase/migrations/20260101000022_inspection_template_system.sql) — the
 * mechanism that keeps a historical inspection showing the exact checklist
 * it was submitted against, since the old version's row (and every
 * inspection pointing at it) is never mutated. */
export async function createTemplateVersion(templateId: string): Promise<string> {
  const { data, error } = await supabase.rpc("create_template_version", { p_source_template_id: templateId });
  if (error) throw error;
  return data;
}

export interface TemplateItemInput {
  template_id: string;
  company_id: string | null;
  section?: string | null;
  label: string;
  instructions?: string | null;
  item_type: TemplateItemType;
  sort_order: number;
  is_required?: boolean;
  requires_photo?: boolean;
  requires_video?: boolean;
  severity?: Severity;
  auto_creates_defect?: boolean;
  triggers_out_of_service?: boolean;
  conditional_parent_item_id?: string | null;
  conditional_trigger_value?: string | null;
}

export async function createTemplateItem(input: TemplateItemInput): Promise<InspectionTemplateItem> {
  const { data, error } = await supabase.from("inspection_template_items").insert(input).select("*").single();
  if (error) throw error;
  return data;
}

export async function updateTemplateItem(itemId: string, patch: Partial<TemplateItemInput>): Promise<void> {
  const { error } = await supabase.from("inspection_template_items").update(patch).eq("id", itemId);
  if (error) throw error;
}

export async function deleteTemplateItem(itemId: string): Promise<void> {
  const { error } = await supabase.from("inspection_template_items").update({ deleted_at: new Date().toISOString() }).eq("id", itemId);
  if (error) throw error;
}

/** Atomic bulk reorder — see reorder_template_items() in the same
 * migration; avoids the unique-index race a client doing plain sequential
 * updates over separate PostgREST requests would risk. */
export async function reorderTemplateItems(templateId: string, orderedItemIds: string[]): Promise<void> {
  const { error } = await supabase.rpc("reorder_template_items", {
    p_template_id: templateId,
    p_ordered_item_ids: orderedItemIds,
  });
  if (error) throw error;
}
