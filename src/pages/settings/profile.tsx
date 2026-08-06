import { useAuth } from "@/app/providers/auth-provider";
import { PageContainer } from "@/components/layout/page-container";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROLE_LABELS } from "@/types/domain";

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

function ProfileSettingsPage() {
  const { profile } = useAuth();

  return (
    <PageContainer title="Profile & Settings" description="Your account details">
      <Card>
        <CardHeader className="flex-row items-center gap-4">
          <Avatar className="size-14">
            <AvatarFallback className="text-lg">{profile ? initials(profile.full_name) : "?"}</AvatarFallback>
          </Avatar>
          <div>
            <CardTitle>{profile?.full_name ?? "—"}</CardTitle>
            <p className="text-sm text-muted-foreground">{profile ? ROLE_LABELS[profile.role] : ""}</p>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Full name</Label>
            <Input id="profile-name" defaultValue={profile?.full_name ?? ""} disabled />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-email">Email</Label>
            <Input id="profile-email" defaultValue={profile?.email ?? ""} disabled />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-phone">Phone</Label>
            <Input id="profile-phone" defaultValue={profile?.phone ?? ""} placeholder="Not set" disabled />
          </div>
        </CardContent>
      </Card>
      <Button disabled className="w-fit">
        Save changes
      </Button>
    </PageContainer>
  );
}

export { ProfileSettingsPage };
