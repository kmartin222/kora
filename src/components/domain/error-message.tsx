import { CircleAlertIcon, RefreshCwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorMessageProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}

/** Inline error state for a failed query/mutation — distinct from ErrorBoundary, which catches render-time crashes. */
function ErrorMessage({
  title = "Couldn't load this",
  description = "Something went wrong reaching the server. Check your connection and try again.",
  onRetry,
  className,
}: ErrorMessageProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-3 rounded-lg border-2 border-destructive/30 bg-destructive/5 px-6 py-8 text-center",
        className,
      )}
    >
      <CircleAlertIcon className="size-8 text-destructive" />
      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCwIcon />
          Retry
        </Button>
      )}
    </div>
  );
}

export { ErrorMessage };
