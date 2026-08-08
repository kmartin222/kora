import { CloudOffIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

function OfflinePage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-warning/15 text-warning-foreground">
        <CloudOffIcon className="size-7" />
      </div>
      <div className="space-y-1">
        <h1 className="text-xl font-bold text-foreground">You're offline</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          This page needs a connection the first time you open it. Anything you've already
          loaded — like an in-progress inspection — is still saved on this device.
        </p>
      </div>
      <Button onClick={() => window.location.reload()}>Try again</Button>
    </div>
  );
}

export { OfflinePage };
