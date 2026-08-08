import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { useUpsertMechanicDetail } from "@/features/users/hooks/use-employees";
import { mechanicDetailsSchema, type MechanicDetailsValues } from "@/features/users/schemas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MechanicDetail, UserCompanyMembership } from "@/types/database";

function field(label: string, value: ReactNode) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-sm text-foreground">{value ?? <span className="text-muted-foreground">Not set</span>}</p>
    </div>
  );
}

function MechanicDetailsReadOnly({ detail }: { detail: MechanicDetail | null }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Mechanic qualifications</CardTitle>
        <CardDescription>Managed by your fleet manager — contact them to request a change.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-3">
        {field("Mechanic employee ID", detail?.mechanic_employee_id)}
        {field("ASE certified", detail ? (detail.ase_certified ? "Yes" : "No") : null)}
        {field("On-call", detail ? (detail.on_call ? "Yes" : "No") : null)}
        {field("Normal work schedule", detail?.normal_work_schedule)}
        {field(
          "Areas of expertise",
          detail?.areas_of_expertise.length
            ? detail.areas_of_expertise.map((a) => (
                <Badge key={a} variant="outline" className="mr-1">
                  {a}
                </Badge>
              ))
            : null,
        )}
      </CardContent>
    </Card>
  );
}

function MechanicDetailsEditable({
  membership,
  detail,
}: {
  membership: UserCompanyMembership;
  detail: MechanicDetail | null;
}) {
  const upsert = useUpsertMechanicDetail(membership.company_id, membership.id);

  const form = useForm<MechanicDetailsValues>({
    resolver: zodResolver(mechanicDetailsSchema),
    defaultValues: {
      mechanic_employee_id: detail?.mechanic_employee_id ?? "",
      areas_of_expertise: detail?.areas_of_expertise.join(", ") ?? "",
      ase_certified: detail?.ase_certified ?? false,
      on_call: detail?.on_call ?? false,
      normal_work_schedule: detail?.normal_work_schedule ?? "",
      assigned_service_vehicle_id: detail?.assigned_service_vehicle_id ?? "",
    },
  });

  function onSubmit(values: MechanicDetailsValues) {
    upsert.mutate({
      mechanic_employee_id: values.mechanic_employee_id || null,
      areas_of_expertise: values.areas_of_expertise
        ? values.areas_of_expertise.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      ase_certified: values.ase_certified,
      on_call: values.on_call,
      normal_work_schedule: values.normal_work_schedule || null,
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Mechanic qualifications</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="mechanic_employee_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mechanic employee ID</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="MECH-01" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="normal_work_schedule"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Normal work schedule</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Mon–Fri, 6:00 AM–2:30 PM" />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="areas_of_expertise"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Areas of expertise</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Hydraulics, Brake systems, Electrical" />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className="flex flex-wrap gap-6">
              <FormField
                control={form.control}
                name="ase_certified"
                render={({ field }) => (
                  <Label className="flex items-center gap-2 font-normal">
                    <Checkbox checked={field.value} onCheckedChange={(c) => field.onChange(!!c)} />
                    ASE certified
                  </Label>
                )}
              />
              <FormField
                control={form.control}
                name="on_call"
                render={({ field }) => (
                  <Label className="flex items-center gap-2 font-normal">
                    <Checkbox checked={field.value} onCheckedChange={(c) => field.onChange(!!c)} />
                    Currently on-call
                  </Label>
                )}
              />
            </div>

            <Button type="submit" disabled={form.formState.isSubmitting}>
              Save changes
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export { MechanicDetailsReadOnly, MechanicDetailsEditable };
