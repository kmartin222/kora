import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useUpsertEmployeeDetail } from "@/features/users/hooks/use-employees";
import { generalInfoSchema, type GeneralInfoValues } from "@/features/users/schemas";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/lib/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { EmployeeDetail, UserCompanyMembership, UserProfile } from "@/types/database";
import { SHIFT_LABELS, SHIFT_TYPES } from "@/types/domain";
import type { MembershipWithRelations } from "@/features/users/api/memberships";

const TIMEZONES = [
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "America/Anchorage",
  "Pacific/Honolulu",
];

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "zh", label: "中文" },
];

interface GeneralInfoSectionProps {
  profile: UserProfile;
  membership: UserCompanyMembership;
  employeeDetail: EmployeeDetail | null;
  /** True when the viewer is a supervisor/company_admin editing someone
   * else — unlocks the HR-managed fields. Self-editing users only ever see
   * their own contact/preference fields as editable (RLS would reject a
   * self-write to employee_details anyway — see docs/RLS_MODEL.md). */
  canEditAdminFields: boolean;
  supervisorOptions: MembershipWithRelations[];
}

function GeneralInfoSection({
  profile,
  membership,
  employeeDetail,
  canEditAdminFields,
  supervisorOptions,
}: GeneralInfoSectionProps) {
  const queryClient = useQueryClient();
  const upsertEmployeeDetail = useUpsertEmployeeDetail(membership.company_id, membership.id);

  const form = useForm<GeneralInfoValues>({
    resolver: zodResolver(generalInfoSchema),
    defaultValues: {
      first_name: profile.first_name,
      middle_name: profile.middle_name ?? "",
      last_name: profile.last_name,
      preferred_name: profile.preferred_name ?? "",
      phone: profile.phone ?? "",
      preferred_language: profile.preferred_language,
      timezone: profile.timezone,
      employee_number: employeeDetail?.employee_number ?? "",
      job_title: employeeDetail?.job_title ?? "",
      hire_date: employeeDetail?.hire_date ?? "",
      shift: employeeDetail?.shift ?? undefined,
      supervisor_membership_id: employeeDetail?.supervisor_membership_id ?? "",
    },
  });

  async function onSubmit(values: GeneralInfoValues) {
    const { error: profileError } = await supabase
      .from("user_profiles")
      .update({
        first_name: values.first_name,
        middle_name: values.middle_name || null,
        last_name: values.last_name,
        preferred_name: values.preferred_name || null,
        phone: values.phone || null,
        preferred_language: values.preferred_language,
        timezone: values.timezone,
      })
      .eq("id", profile.id);

    if (profileError) {
      toast.error("Couldn't save profile", { description: profileError.message });
      return;
    }

    if (canEditAdminFields) {
      await upsertEmployeeDetail.mutateAsync({
        employee_number: values.employee_number || null,
        job_title: values.job_title || null,
        hire_date: values.hire_date || null,
        shift: values.shift ?? null,
        supervisor_membership_id: values.supervisor_membership_id || null,
      });
    } else {
      toast.success("Profile updated");
    }

    void queryClient.invalidateQueries({ queryKey: ["my-memberships"] });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">General information</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FormField
                control={form.control}
                name="first_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="middle_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Middle name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Optional" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="last_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="preferred_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preferred name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Optional" />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label>Email</Label>
                <Input value={profile.email} disabled />
              </div>
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mobile phone</FormLabel>
                    <FormControl>
                      <Input type="tel" {...field} placeholder="(555) 555-5555" />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="preferred_language"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preferred language</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {LANGUAGES.map((l) => (
                          <SelectItem key={l.code} value={l.code}>
                            {l.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="timezone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Time zone</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {TIMEZONES.map((tz) => (
                          <SelectItem key={tz} value={tz}>
                            {tz.replace("_", " ")}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>

            {canEditAdminFields && (
              <>
                <div className="border-t border-border pt-4">
                  <p className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Employment details
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <FormField
                      control={form.control}
                      name="employee_number"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Employee ID</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="job_title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Job title</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="hire_date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Hire date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="shift"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Shift</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Choose a shift" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {SHIFT_TYPES.map((s) => (
                                <SelectItem key={s} value={s}>
                                  {SHIFT_LABELS[s]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="supervisor_membership_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Supervisor</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="None" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {supervisorOptions
                                .filter((m) => m.id !== membership.id)
                                .map((m) => (
                                  <SelectItem key={m.id} value={m.id}>
                                    {m.user_profiles ? `${m.user_profiles.first_name} ${m.user_profiles.last_name}` : "—"}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </>
            )}

            <Button type="submit" disabled={form.formState.isSubmitting}>
              Save changes
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export { GeneralInfoSection };
