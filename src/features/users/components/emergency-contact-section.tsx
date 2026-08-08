import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useUpsertEmployeeDetail } from "@/features/users/hooks/use-employees";
import { emergencyContactSchema, type EmergencyContactValues } from "@/features/users/schemas";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import type { EmployeeDetail, UserCompanyMembership } from "@/types/database";

function EmergencyContactSection({
  membership,
  employeeDetail,
}: {
  membership: UserCompanyMembership;
  employeeDetail: EmployeeDetail | null;
}) {
  const upsertEmployeeDetail = useUpsertEmployeeDetail(membership.company_id, membership.id);

  const form = useForm<EmergencyContactValues>({
    resolver: zodResolver(emergencyContactSchema),
    defaultValues: {
      emergency_contact_name: employeeDetail?.emergency_contact_name ?? "",
      emergency_contact_phone: employeeDetail?.emergency_contact_phone ?? "",
      emergency_contact_relationship: employeeDetail?.emergency_contact_relationship ?? "",
    },
  });

  function onSubmit(values: EmergencyContactValues) {
    upsertEmployeeDetail.mutate({
      emergency_contact_name: values.emergency_contact_name || null,
      emergency_contact_phone: values.emergency_contact_phone || null,
      emergency_contact_relationship: values.emergency_contact_relationship || null,
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Emergency contact</CardTitle>
        <CardDescription>Who should the office call if something happens on shift?</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="emergency_contact_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="emergency_contact_phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl>
                      <Input type="tel" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="emergency_contact_relationship"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Relationship</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Spouse, parent, sibling…" />
                    </FormControl>
                  </FormItem>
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

export { EmergencyContactSection };
