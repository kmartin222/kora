import { FUEL_LEVEL_LABEL, STARTING_ENGINE_HOURS_LABEL, STARTING_MILEAGE_LABEL } from "@/features/pretrip/constants";
import type { InspectionResponse, InspectionTemplateItem } from "@/types/database";

/** Labels given their own dedicated wizard step instead of the generic
 * checklist renderer — excluded from every section's rendered item list. */
const DEDICATED_STEP_LABELS = new Set([STARTING_MILEAGE_LABEL, STARTING_ENGINE_HOURS_LABEL, FUEL_LEVEL_LABEL]);

export function findItemByLabel(items: InspectionTemplateItem[], label: string): InspectionTemplateItem | undefined {
  return items.find((i) => i.label === label);
}

export function findResponse(responses: InspectionResponse[], templateItemId: string): InspectionResponse | undefined {
  return responses.find((r) => r.template_item_id === templateItemId);
}

export interface ChecklistSection {
  section: string;
  items: InspectionTemplateItem[];
}

/** Groups top-level (non-conditional) items by section, in template
 * sort_order, excluding the three items rendered by dedicated steps.
 * Conditional follow-up items are rendered inline under their parent by
 * ChecklistSectionStep, not as their own section entries. */
export function groupChecklistSections(items: InspectionTemplateItem[]): ChecklistSection[] {
  const topLevel = items.filter((i) => !i.conditional_parent_item_id && !DEDICATED_STEP_LABELS.has(i.label));
  const sections: ChecklistSection[] = [];
  for (const item of topLevel) {
    const sectionName = item.section ?? "General";
    let section = sections.find((s) => s.section === sectionName);
    if (!section) {
      section = { section: sectionName, items: [] };
      sections.push(section);
    }
    section.items.push(item);
  }
  return sections;
}

export function conditionalChildrenOf(items: InspectionTemplateItem[], parentItemId: string): InspectionTemplateItem[] {
  return items.filter((i) => i.conditional_parent_item_id === parentItemId);
}

/** Mirrors submit_inspection()'s applicability check: a conditional item only
 * counts once its parent's answer matches the trigger value. */
export function isItemApplicable(item: InspectionTemplateItem, items: InspectionTemplateItem[], responses: InspectionResponse[]): boolean {
  if (!item.conditional_parent_item_id) return true;
  const parent = items.find((i) => i.id === item.conditional_parent_item_id);
  if (!parent) return true;
  const parentResponse = findResponse(responses, parent.id);
  if (!parentResponse) return false;
  const parentValue = parentResponse.result ?? parentResponse.text_value ?? (parentResponse.boolean_value === null ? null : String(parentResponse.boolean_value));
  return parentValue === item.conditional_trigger_value;
}

export function isItemAnswered(item: InspectionTemplateItem, responses: InspectionResponse[]): boolean {
  const response = findResponse(responses, item.id);
  if (!response) return false;
  switch (item.item_type) {
    case "pass_fail_na":
      return response.result !== null;
    case "yes_no":
      return response.boolean_value !== null;
    case "numeric":
      return response.numeric_value !== null;
    case "text":
      return !!response.text_value?.trim();
    default:
      return false;
  }
}

/** Whether an already-answered response counts as a failing/flagged answer —
 * mirrors the critical-failure detection in submit_inspection(). */
export function isResponseFailing(item: InspectionTemplateItem, response: InspectionResponse | undefined): boolean {
  if (!response) return false;
  if (item.item_type === "pass_fail_na") return response.result === "fail";
  if (item.item_type === "yes_no") return response.boolean_value === false;
  return false;
}

export interface FailingItem {
  item: InspectionTemplateItem;
  response: InspectionResponse;
}

export function collectFailingItems(items: InspectionTemplateItem[], responses: InspectionResponse[]): FailingItem[] {
  const failing: FailingItem[] = [];
  for (const item of items) {
    const response = findResponse(responses, item.id);
    if (response && isResponseFailing(item, response)) failing.push({ item, response });
  }
  return failing;
}
