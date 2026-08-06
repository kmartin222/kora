import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/app/providers/auth-provider";
import { PageContainer } from "@/components/layout/page-container";
import { Card, CardContent } from "@/components/ui/card";
import { CardListSkeleton } from "@/components/domain/loading-skeleton";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/lib/supabase/client";
import type { NotificationPreference } from "@/types/database";
import { type NotificationType, NOTIFICATION_TYPES } from "@/types/domain";

const PREFERENCE_COPY: Record<NotificationType, { label: string; description: string }> = {
  breakdown_reported: { label: "Breakdown reports", description: "New breakdown reports affecting your role" },
  mechanic_dispatched: { label: "Mechanic dispatched", description: "A mechanic has been sent to a breakdown" },
  work_order_updated: { label: "Work order updates", description: "Status changes on work orders assigned to you" },
  damage_review_needed: { label: "Damage review needed", description: "New damage reports awaiting a decision" },
  inspection_flagged: { label: "Flagged inspections", description: "Inspections submitted with failed checklist items" },
  defect_reported: { label: "Defect reports", description: "New defects reported on your fleet" },
  service_call_updated: { label: "Service call updates", description: "Roadside vendor status changes" },
  invitation_received: { label: "Invitations", description: "When you're invited to join a company" },
  approval_needed: { label: "Approvals needed", description: "Pending employees awaiting your approval" },
  comment_added: { label: "Comments", description: "New comments on records you're following" },
};

async function fetchPreferences(userId: string, companyId: string): Promise<NotificationPreference[]> {
  const { data, error } = await supabase
    .from("notification_preferences")
    .select("*")
    .eq("user_id", userId)
    .eq("company_id", companyId);
  if (error) throw error;
  return data ?? [];
}

function NotificationsSettingsPage() {
  const { user, companyId } = useAuth();
  const queryClient = useQueryClient();

  const { data: preferences, isLoading } = useQuery({
    queryKey: ["notification-preferences", user?.id, companyId],
    queryFn: () => fetchPreferences(user!.id, companyId!),
    enabled: !!user && !!companyId,
  });

  async function togglePreference(type: NotificationType, field: "in_app_enabled" | "email_enabled", value: boolean) {
    if (!user || !companyId) return;
    const existing = preferences?.find((p) => p.type === type);
    const { error } = await supabase.from("notification_preferences").upsert(
      {
        user_id: user.id,
        company_id: companyId,
        type,
        in_app_enabled: field === "in_app_enabled" ? value : (existing?.in_app_enabled ?? true),
        email_enabled: field === "email_enabled" ? value : (existing?.email_enabled ?? true),
      },
      { onConflict: "user_id,company_id,type" },
    );
    if (!error) {
      void queryClient.invalidateQueries({ queryKey: ["notification-preferences", user.id, companyId] });
    }
  }

  return (
    <PageContainer title="Notification Preferences" description="Choose what you're alerted about in-app and by email">
      {isLoading ? (
        <CardListSkeleton />
      ) : (
        <Card>
          <CardContent className="divide-y divide-border p-0">
            {NOTIFICATION_TYPES.map((type) => {
              const copy = PREFERENCE_COPY[type];
              const pref = preferences?.find((p) => p.type === type);
              const inAppEnabled = pref?.in_app_enabled ?? true;
              return (
                <div key={type} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div>
                    <Label htmlFor={type} className="text-sm font-semibold text-foreground">
                      {copy.label}
                    </Label>
                    <p className="mt-0.5 text-sm text-muted-foreground">{copy.description}</p>
                  </div>
                  <Switch
                    id={type}
                    checked={inAppEnabled}
                    onCheckedChange={(checked) => void togglePreference(type, "in_app_enabled", checked)}
                  />
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </PageContainer>
  );
}

export { NotificationsSettingsPage };
