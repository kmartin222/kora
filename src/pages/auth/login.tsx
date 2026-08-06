import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircleIcon, TruckIcon } from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/app/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/lib/supabase/client";
import { ROLE_LABELS, ROLES } from "@/types/domain";
import type { Profile } from "@/types/database";

const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginValues = z.infer<typeof loginSchema>;

function makeDevProfile(role: (typeof ROLES)[number]): Profile {
  return {
    id: `dev-${role}`,
    company_id: "dev-company",
    role,
    status: "active",
    full_name: `Preview ${ROLE_LABELS[role]}`,
    email: `${role}@preview.fleetguard.dev`,
    phone: null,
    avatar_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

function LoginPage() {
  const navigate = useNavigate();
  const { previewRoleForDev } = useAuth();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginValues) {
    setIsSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword(values);
    setIsSubmitting(false);

    if (error) {
      toast.error("Couldn't sign in", { description: error.message });
      return;
    }

    navigate("/", { replace: true });
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-secondary/40 p-4">
      <div className="flex items-center gap-2 text-xl font-bold text-foreground">
        <span className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <TruckIcon className="size-5.5" />
        </span>
        FleetGuard
      </div>

      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
          <CardDescription>Use the account your fleet administrator set up for you.</CardDescription>
        </CardHeader>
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
                      <Input type="email" autoComplete="username" placeholder="you@company.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input type="password" autoComplete="current-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <LoaderCircleIcon className="animate-spin" />}
                Sign in
              </Button>
            </form>
          </Form>

          {import.meta.env.DEV && previewRoleForDev && (
            <>
              <Separator className="my-5" />
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">
                  Development preview — no backend required
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {ROLES.map((role) => (
                    <Button
                      key={role}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-auto min-h-10 py-2 text-xs whitespace-normal"
                      onClick={() => {
                        previewRoleForDev(makeDevProfile(role));
                        navigate("/", { replace: true });
                      }}
                    >
                      {ROLE_LABELS[role]}
                    </Button>
                  ))}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export { LoginPage };
