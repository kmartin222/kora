import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useUpsertDriverDetail } from "@/features/users/hooks/use-employees";
import { driverDetailsSchema, type DriverDetailsValues } from "@/features/users/schemas";
import { StatusBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { DriverDetail, UserCompanyMembership } from "@/types/database";
import { CDL_STATUSES, TRAINING_STATUSES, VEHICLE_TYPES } from "@/types/domain";

function field(label: string, value: ReactNode) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-sm text-foreground">{value ?? <span className="text-muted-foreground">Not set</span>}</p>
    </div>
  );
}

/** Read-only summary — used on a driver's own profile page, since only leadership can edit this data. */
function DriverDetailsReadOnly({ detail }: { detail: DriverDetail | null }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Driver qualifications</CardTitle>
        <CardDescription>Managed by your fleet manager — contact them to request a change.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-3">
        {field("License number", detail?.license_number)}
        {field("License state", detail?.license_state)}
        {field("License class", detail?.license_class)}
        {field("License expires", detail?.license_expires_on)}
        {field("CDL status", detail && <StatusBadge status={detail.cdl_status} />)}
        {field("CDL class", detail?.cdl_class)}
        {field("Medical cert expires", detail?.medical_cert_expires_on)}
        {field(
          "Approved vehicle types",
          detail?.approved_vehicle_types.length
            ? detail.approved_vehicle_types.map((t) => (
                <Badge key={t} variant="outline" className="mr-1">
                  {t.replace("_", " ")}
                </Badge>
              ))
            : null,
        )}
        {field("Training status", detail && <StatusBadge status={detail.training_status} />)}
        {field("Driver status", detail && <StatusBadge status={detail.driver_status} />)}
      </CardContent>
    </Card>
  );
}

/** Editable form — used by supervisor/company_admin on an employee's detail page. */
function DriverDetailsEditable({
  membership,
  detail,
}: {
  membership: UserCompanyMembership;
  detail: DriverDetail | null;
}) {
  const upsert = useUpsertDriverDetail(membership.company_id, membership.id);

  const form = useForm<DriverDetailsValues>({
    resolver: zodResolver(driverDetailsSchema),
    defaultValues: {
      license_number: detail?.license_number ?? "",
      license_state: detail?.license_state ?? "",
      license_class: detail?.license_class ?? "",
      license_expires_on: detail?.license_expires_on ?? "",
      cdl_status: detail?.cdl_status ?? "none",
      cdl_class: detail?.cdl_class ?? "",
      cdl_endorsements: detail?.cdl_endorsements.join(", ") ?? "",
      approved_vehicle_types: detail?.approved_vehicle_types ?? [],
      medical_cert_expires_on: detail?.medical_cert_expires_on ?? "",
      training_status: detail?.training_status ?? "not_started",
      training_completed_at: detail?.training_completed_at ?? "",
    },
  });

  const cdlStatus = useWatch({ control: form.control, name: "cdl_status" });

  function onSubmit(values: DriverDetailsValues) {
    upsert.mutate({
      license_number: values.license_number || null,
      license_state: values.license_state || null,
      license_class: values.license_class || null,
      license_expires_on: values.license_expires_on || null,
      cdl_status: values.cdl_status,
      cdl_class: values.cdl_status === "licensed" ? values.cdl_class || null : null,
      cdl_endorsements: values.cdl_endorsements
        ? values.cdl_endorsements.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      approved_vehicle_types: values.approved_vehicle_types,
      medical_cert_expires_on: values.medical_cert_expires_on || null,
      training_status: values.training_status,
      training_completed_at: values.training_completed_at || null,
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Driver qualifications</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FormField
                control={form.control}
                name="license_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>License number</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="license_state"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>License state</FormLabel>
                    <FormControl>
                      <Input {...field} maxLength={2} placeholder="CA" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="license_class"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>License class</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="license_expires_on"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>License expires</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cdl_status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CDL status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {CDL_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s === "none" ? "No CDL" : s === "permit" ? "Learner's permit" : "Licensed"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cdl_class"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CDL class</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="A, B, or C" disabled={cdlStatus !== "licensed"} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cdl_endorsements"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CDL endorsements</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="air_brakes, tank_vehicle" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="medical_cert_expires_on"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Medical cert expires</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="training_status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Training status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {TRAINING_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s.replace("_", " ")}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="training_completed_at"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Training completed</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="approved_vehicle_types"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Approved vehicle types</FormLabel>
                  <div className="flex flex-wrap gap-3">
                    {VEHICLE_TYPES.map((type) => (
                      <Label key={type} className="flex items-center gap-2 font-normal">
                        <Checkbox
                          checked={field.value.includes(type)}
                          onCheckedChange={(checked) => {
                            field.onChange(checked ? [...field.value, type] : field.value.filter((t) => t !== type));
                          }}
                        />
                        {type.replace("_", " ")}
                      </Label>
                    ))}
                  </div>
                </FormItem>
              )}
            />

            <Button type="submit" disabled={form.formState.isSubmitting}>
              Save changes
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export { DriverDetailsReadOnly, DriverDetailsEditable };
