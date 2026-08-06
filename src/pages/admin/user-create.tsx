import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlusIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/app/providers/auth-provider";
import { PageContainer } from "@/components/layout/page-container";
import { WarningBanner } from "@/components/layout/warning-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createEmployeeSchema, type CreateEmployeeValues } from "@/features/users/schemas";
import { supabase } from "@/lib/supabase/client";
import { ROLE_LABELS, ROLES } from "@/types/domain";

const CREATABLE_ROLES = ROLES.filter((role) => role !== "super_admin");

function AdminUserCreatePage() {
  const { companyId } = useAuth();
  const navigate = useNavigate();

  const form = useForm<CreateEmployeeValues>({
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: { fullName: "", email: "", role: undefined, temporaryPassword: "" },
  });

  async function onSubmit(values: CreateEmployeeValues) {
    if (!companyId) return;
    const [first_name, ...rest] = values.fullName.trim().split(/\s+/);
    const last_name = rest.join(" ") || first_name;

    const { error } = await supabase.functions.invoke("admin-create-employee", {
      body: {
        company_id: companyId,
        email: values.email,
        first_name,
        last_name,
        role_code: values.role,
        temporary_password: values.temporaryPassword,
      },
    });

    if (error) {
      toast.error("Couldn't create employee", { description: error.message });
      return;
    }

    toast.success("Employee account created");
    navigate("/admin/users");
  }

  return (
    <PageContainer
      title="Create Employee"
      description="Set up an account that's active immediately, with a temporary password"
    >
      <WarningBanner
        variant="warning"
        title="Requires the admin-create-employee Edge Function to be deployed"
        description="This calls supabase/functions/admin-create-employee, which needs a linked Supabase project — it isn't deployed in this environment yet. Until then, use Invite Employee instead."
      />
      <Card className="max-w-lg">
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full name</FormLabel>
                    <FormControl>
                      <Input placeholder="Jordan Reyes" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Work email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="jordan.reyes@company.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {CREATABLE_ROLES.map((role) => (
                          <SelectItem key={role} value={role}>
                            {ROLE_LABELS[role]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="temporaryPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Temporary password</FormLabel>
                    <FormControl>
                      <Input type="text" placeholder="At least 8 characters" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                <UserPlusIcon />
                Create Employee
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </PageContainer>
  );
}

export { AdminUserCreatePage };
