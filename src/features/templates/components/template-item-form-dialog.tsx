import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useCreateTemplateItem, useUpdateTemplateItem } from "@/features/templates/hooks/use-templates";
import { templateItemSchema, type TemplateItemFormValues } from "@/features/templates/schemas";
import type { InspectionTemplateItem } from "@/types/database";
import { SEVERITIES, TEMPLATE_ITEM_TYPE_LABELS, TEMPLATE_ITEM_TYPES } from "@/types/domain";

interface TemplateItemFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templateId: string;
  items: InspectionTemplateItem[];
  nextSortOrder: number;
  existingItem?: InspectionTemplateItem;
}

/** Add/edit dialog for one checklist item — every field the spec calls for:
 * section, label, instructions, response type, required status, per-item
 * photo/video requirement, severity, automatic defect creation, the
 * out-of-service trigger, and an optional conditional follow-up
 * (limited to one level deep — a follow-up can't itself have a follow-up,
 * keeping the branching easy to reason about in both this editor and a
 * future submission UI). */
function TemplateItemFormDialog({ open, onOpenChange, templateId, items, nextSortOrder, existingItem }: TemplateItemFormDialogProps) {
  const createItem = useCreateTemplateItem(templateId);
  const updateItem = useUpdateTemplateItem(templateId);

  // Only top-level items (not already a follow-up) can be a follow-up's
  // parent, and an item can't follow up on itself.
  const parentCandidates = items.filter((i) => !i.conditional_parent_item_id && i.id !== existingItem?.id);

  const form = useForm<TemplateItemFormValues>({
    resolver: zodResolver(templateItemSchema),
    defaultValues: existingItem
      ? {
          section: existingItem.section ?? "",
          label: existingItem.label,
          instructions: existingItem.instructions ?? "",
          item_type: existingItem.item_type,
          is_required: existingItem.is_required,
          requires_photo: existingItem.requires_photo,
          requires_video: existingItem.requires_video,
          severity: existingItem.severity,
          auto_creates_defect: existingItem.auto_creates_defect,
          triggers_out_of_service: existingItem.triggers_out_of_service,
          conditional_parent_item_id: existingItem.conditional_parent_item_id ?? "",
          conditional_trigger_value: existingItem.conditional_trigger_value ?? "",
        }
      : {
          section: "",
          label: "",
          instructions: "",
          item_type: "pass_fail_na",
          is_required: true,
          requires_photo: false,
          requires_video: false,
          severity: "medium",
          auto_creates_defect: false,
          triggers_out_of_service: false,
          conditional_parent_item_id: "",
          conditional_trigger_value: "",
        },
  });

  async function onSubmit(values: TemplateItemFormValues) {
    const payload = {
      section: values.section || null,
      label: values.label,
      instructions: values.instructions || null,
      item_type: values.item_type,
      is_required: values.is_required,
      requires_photo: values.requires_photo,
      requires_video: values.requires_video,
      severity: values.severity,
      auto_creates_defect: values.auto_creates_defect,
      triggers_out_of_service: values.triggers_out_of_service,
      conditional_parent_item_id: values.conditional_parent_item_id || null,
      conditional_trigger_value: values.conditional_parent_item_id ? values.conditional_trigger_value || null : null,
    };

    if (existingItem) {
      await updateItem.mutateAsync({ itemId: existingItem.id, patch: payload });
    } else {
      await createItem.mutateAsync({ ...payload, company_id: null, sort_order: nextSortOrder });
    }
    onOpenChange(false);
  }

  const isPending = createItem.isPending || updateItem.isPending;
  const watchParent = useWatch({ control: form.control, name: "conditional_parent_item_id" });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{existingItem ? "Edit checklist item" : "Add checklist item"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="section"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Section</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g. Exterior" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="item_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Response type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {TEMPLATE_ITEM_TYPES.map((t) => (
                          <SelectItem key={t} value={t}>
                            {TEMPLATE_ITEM_TYPE_LABELS[t]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="label"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Item label</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g. Service & parking brakes" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="instructions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Instructions</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={2} placeholder="What should the inspector actually check?" />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="severity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Severity if this item fails</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {SEVERITIES.map((s) => (
                        <SelectItem key={s} value={s} className="capitalize">
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />

            <div className="space-y-3 rounded-lg border border-border p-3">
              <SwitchRow control={form.control} name="is_required" label="Required to complete the inspection" />
              <SwitchRow control={form.control} name="requires_photo" label="Requires a photo" />
              <SwitchRow control={form.control} name="requires_video" label="Requires a video" />
              <SwitchRow control={form.control} name="auto_creates_defect" label="Automatically create a defect report on failure" />
              <SwitchRow control={form.control} name="triggers_out_of_service" label="Automatically mark the vehicle out of service on failure" />
            </div>

            <div className="space-y-3 rounded-lg border border-border p-3">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Conditional follow-up (optional)</p>
              <FormField
                control={form.control}
                name="conditional_parent_item_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Only show this item after</FormLabel>
                    <Select
                      onValueChange={(v) => field.onChange(v === "none" ? "" : v)}
                      value={field.value || "none"}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Always show (no condition)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">Always show (no condition)</SelectItem>
                        {parentCandidates.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              {watchParent && (
                <FormField
                  control={form.control}
                  name="conditional_trigger_value"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>...is answered</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g. fail, true, or a specific value" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <DialogFooter>
              <Button type="submit" disabled={isPending}>
                {existingItem ? "Save item" : "Add item"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function SwitchRow({
  control,
  name,
  label,
}: {
  control: ReturnType<typeof useForm<TemplateItemFormValues>>["control"];
  name: "is_required" | "requires_photo" | "requires_video" | "auto_creates_defect" | "triggers_out_of_service";
  label: string;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex flex-row items-center justify-between gap-3">
          <FormLabel className="font-normal">{label}</FormLabel>
          <FormControl>
            <Switch checked={field.value} onCheckedChange={field.onChange} />
          </FormControl>
        </FormItem>
      )}
    />
  );
}

export { TemplateItemFormDialog };
