import { zodResolver } from "@hookform/resolvers/zod";
import { SendIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "@/app/providers/auth-provider";
import { PageContainer } from "@/components/layout/page-container";
import { WarningBanner } from "@/components/layout/warning-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useInviteEmployee } from "@/features/users/hooks/use-employees";
import { ROLE_LABELS, ROLES } from "@/types/domain";

const inviteSchema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
  role: z.enum(ROLES, { message: "Choose a role" }),
});

type InviteValues = z.infer<typeof inviteSchema>;

const INVITABLE_ROLES = ROLES.filter((role) => role !== "super_admin");

function AdminUserInvitePage() {
  const { companyId } = useAuth();
  const navigate = useNavigate();
  const inviteEmployee = useInviteEmployee(companyId);

  const form = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: "", role: undefined },
  });

  async function onSubmit(values: InviteValues) {
    await inviteEmployee.mutateAsync(values);
    navigate("/admin/users");
  }

  return (
    <PageContainer title="Invite Employee" description="They'll get an email to set a password and join your company">
      <WarningBanner
        variant="info"
        title="Email delivery isn't wired up yet"
        description="The invitation record and secure token are created for real — an admin can see it under Outstanding Invitations — but no email is actually sent until a delivery Edge Function is deployed. See docs/RLS_MODEL.md §11."
      />
      <Card className="max-w-lg">
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                        {INVITABLE_ROLES.map((role) => (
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
              <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                <SendIcon />
                Send Invitation
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </PageContainer>
  );
}

export { AdminUserInvitePage };
