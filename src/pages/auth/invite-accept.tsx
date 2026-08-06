import { MailCheckIcon } from "lucide-react";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** Placeholder for the invite-accept flow described in the architecture plan §6 — not wired up yet. */
function InviteAcceptPage() {
  const { token } = useParams();

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-secondary/40 p-4 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        <MailCheckIcon className="size-7" />
      </div>
      <Card className="w-full max-w-sm text-left">
        <CardHeader>
          <CardTitle>Accept your invitation</CardTitle>
          <CardDescription>
            This is where a new driver, mechanic, dispatcher, or admin sets a password and joins
            their company's FleetGuard account.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground">
          Invitation token: <code className="rounded bg-muted px-1.5 py-0.5">{token ?? "unknown"}</code>
        </CardContent>
      </Card>
    </div>
  );
}

export { InviteAcceptPage };
