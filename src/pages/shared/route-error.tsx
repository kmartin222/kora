import { AlertTriangleIcon } from "lucide-react";
import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import { Button } from "@/components/ui/button";

/** react-router errorElement — catches loader/render errors that escape a page's own boundary. */
function RouteErrorPage() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : "An unexpected error occurred while loading this page.";

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangleIcon className="size-7" />
      </div>
      <div className="space-y-1">
        <h1 className="text-xl font-bold text-foreground">Something went wrong</h1>
        <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
      </div>
      <Button onClick={() => window.location.assign("/")}>Back to dashboard</Button>
    </div>
  );
}

export { RouteErrorPage };
