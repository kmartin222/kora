import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { templateSchema, type TemplateFormValues } from "@/features/templates/schemas";
import {
  INSPECTION_CATEGORIES,
  INSPECTION_CATEGORY_LABELS,
  INSPECTION_COMPLETION_RULES,
  INSPECTION_COMPLETION_RULE_LABELS,
  ROLE_LABELS,
  ROLES,
  VEHICLE_TYPE_LABELS,
  VEHICLE_TYPES,
} from "@/types/domain";

interface TemplateFormProps {
  defaultValues: Partial<TemplateFormValues>;
  onSubmit: (values: TemplateFormValues) => Promise<void>;
  submitLabel: string;
}

/** Every template-level field the spec calls for. Checklist items are
 * edited separately on the template detail page once the template (and
 * therefore a template_id to attach items to) exists. */
function TemplateForm({ defaultValues, onSubmit, submitLabel }: TemplateFormProps) {
  const form = useForm<TemplateFormValues>({
    resolver: zodResolver(templateSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "pre_trip",
      custom_type_label: "",
      effective_date: new Date().toISOString().slice(0, 10),
      completion_rule: "required_items_only",
      requires_signature: true,
      requires_gps: true,
      requires_photos: false,
      requires_video: false,
      allow_supervisor_override: true,
      supervisor_override_rules: "",
      is_active: true,
      ...defaultValues,
    },
  });

  const category = useWatch({ control: form.control, name: "category" });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Template</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Template name</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g. Driver Pre-Trip Inspection" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={2} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Inspection type</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {INSPECTION_CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {INSPECTION_CATEGORY_LABELS[c]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {category === "custom" && (
              <>
                <FormField
                  control={form.control}
                  name="custom_type_label"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Custom type label</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g. Weekly Safety Walkthrough" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="performed_by_role"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Performed by</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Choose a role" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {ROLES.filter((r) => r !== "super_admin").map((r) => (
                            <SelectItem key={r} value={r}>
                              {ROLE_LABELS[r]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}
            <FormField
              control={form.control}
              name="vehicle_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vehicle type</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="All vehicle types" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {VEHICLE_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {VEHICLE_TYPE_LABELS[t]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="effective_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Effective date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="completion_rule"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Completion rule</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {INSPECTION_COMPLETION_RULES.map((r) => (
                        <SelectItem key={r} value={r}>
                          {INSPECTION_COMPLETION_RULE_LABELS[r]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Requirements</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <SwitchRow control={form.control} name="requires_signature" label="Require a signature to submit" />
            <SwitchRow control={form.control} name="requires_gps" label="Require GPS capture" />
            <SwitchRow control={form.control} name="requires_photos" label="Require at least one photo" />
            <SwitchRow control={form.control} name="requires_video" label="Require video (optional)" />
            <SwitchRow control={form.control} name="is_active" label="Active — usable for new inspections" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Supervisor override</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <SwitchRow control={form.control} name="allow_supervisor_override" label="Allow a supervisor override" />
            <FormField
              control={form.control}
              name="supervisor_override_rules"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Override rules</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={2} placeholder="When and how may a supervisor override a failed item?" />
                  </FormControl>
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {submitLabel}
        </Button>
      </form>
    </Form>
  );
}

function SwitchRow({
  control,
  name,
  label,
}: {
  control: ReturnType<typeof useForm<TemplateFormValues>>["control"];
  name: "requires_signature" | "requires_gps" | "requires_photos" | "requires_video" | "is_active" | "allow_supervisor_override";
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

export { TemplateForm };
