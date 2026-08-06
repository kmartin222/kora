import { PageContainer } from "@/components/layout/page-container";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

const PREFERENCES = [
  { id: "breakdown_reported", label: "Breakdown reports", description: "New breakdown reports affecting your role" },
  { id: "work_order_updated", label: "Work order updates", description: "Status changes on work orders assigned to you" },
  { id: "damage_review_needed", label: "Damage review needed", description: "New damage reports awaiting a decision" },
  { id: "inspection_flagged", label: "Flagged inspections", description: "Inspections submitted with failed checklist items" },
];

function NotificationsSettingsPage() {
  return (
    <PageContainer title="Notification Preferences" description="Choose what you're alerted about in-app and by email">
      <Card>
        <CardContent className="divide-y divide-border p-0">
          {PREFERENCES.map((pref) => (
            <div key={pref.id} className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <Label htmlFor={pref.id} className="text-sm font-semibold text-foreground">
                  {pref.label}
                </Label>
                <p className="mt-0.5 text-sm text-muted-foreground">{pref.description}</p>
              </div>
              <Switch id={pref.id} defaultChecked disabled />
            </div>
          ))}
        </CardContent>
      </Card>
    </PageContainer>
  );
}

export { NotificationsSettingsPage };
