import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon, Trash2Icon } from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query/query-client";
import { useQueryClient } from "@tanstack/react-query";
import type { MechanicCertification } from "@/types/database";

const certSchema = z.object({
  certification_name: z.string().min(1, "Required"),
  issuing_organization: z.string().optional(),
  issued_on: z.string().optional(),
  expires_on: z.string().optional(),
});
type CertValues = z.infer<typeof certSchema>;

function expiryBadge(expiresOn: string | null | undefined) {
  if (!expiresOn) return null;
  const days = (new Date(expiresOn).getTime() - Date.now()) / 86_400_000;
  if (days < 0) return <Badge variant="destructive">Expired</Badge>;
  if (days < 60) return <Badge variant="warning">Expiring soon</Badge>;
  return null;
}

/** Admin/supervisor-managed certification list with per-cert expiration tracking. */
function MechanicCertificationsCard({
  membershipId,
  companyId,
  certifications,
}: {
  membershipId: string;
  companyId: string;
  certifications: MechanicCertification[];
}) {
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);

  const form = useForm<CertValues>({
    resolver: zodResolver(certSchema),
    defaultValues: { certification_name: "", issuing_organization: "", issued_on: "", expires_on: "" },
  });

  async function onSubmit(values: CertValues) {
    const { error } = await supabase.from("mechanic_certifications").insert({
      membership_id: membershipId,
      company_id: companyId,
      certification_name: values.certification_name,
      issuing_organization: values.issuing_organization || null,
      issued_on: values.issued_on || null,
      expires_on: values.expires_on || null,
    });
    if (error) {
      toast.error("Couldn't add certification", { description: error.message });
      return;
    }
    toast.success("Certification added");
    form.reset();
    setOpen(false);
    void queryClient.invalidateQueries({ queryKey: queryKeys.employeeProfile(membershipId) });
  }

  async function handleDelete(id: string) {
    const { error } = await supabase.from("mechanic_certifications").update({ deleted_at: new Date().toISOString() }).eq("id", id);
    if (error) {
      toast.error("Couldn't remove certification", { description: error.message });
      return;
    }
    void queryClient.invalidateQueries({ queryKey: queryKeys.employeeProfile(membershipId) });
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-base">Certifications</CardTitle>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline">
              <PlusIcon />
              Add certification
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add certification</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="certification_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Certification</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="ASE Medium/Heavy Truck Brakes (T4)" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="issuing_organization"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Issuing organization</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="ASE" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="issued_on"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Issued</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="expires_on"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Expires</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={form.formState.isSubmitting}>
                    Add certification
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent className="divide-y divide-border p-0">
        {certifications.length === 0 ? (
          <p className="px-5 py-6 text-sm text-muted-foreground">No certifications on file yet.</p>
        ) : (
          certifications.map((cert) => (
            <div key={cert.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <div>
                <p className="text-sm font-semibold text-foreground">{cert.certification_name}</p>
                <p className="text-xs text-muted-foreground">
                  {cert.issuing_organization ? `${cert.issuing_organization} · ` : ""}
                  {cert.expires_on ? `Expires ${cert.expires_on}` : "No expiration on file"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {expiryBadge(cert.expires_on)}
                <Button variant="ghost" size="icon" aria-label="Remove certification" onClick={() => void handleDelete(cert.id)}>
                  <Trash2Icon className="text-destructive" />
                </Button>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

export { MechanicCertificationsCard };
