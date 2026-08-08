import { CloudIcon, CloudOffIcon } from "lucide-react";
import { useOnlineStatus } from "@/app/providers/online-status-provider";
import { cn } from "@/lib/utils";

/**
 * Persistent, unmissable connectivity indicator — drivers and mechanics need
 * to know at a glance whether their submissions are syncing live or queued
 * locally (see architecture plan §13, Offline-Data Strategy).
 */
function OfflineStatusIndicator({ className }: { className?: string }) {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground",
          className,
        )}
        title="Connected — changes sync immediately"
      >
        <CloudIcon className="size-3.5" />
        <span className="hidden sm:inline">Online</span>
      </span>
    );
  }

  return (
    <span
      role="status"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md bg-warning px-2 py-1 text-xs font-semibold text-warning-foreground",
        className,
      )}
      title="No connection — new entries will be saved on this device and synced later"
    >
      <CloudOffIcon className="size-3.5" />
      Offline — saving locally
    </span>
  );
}

export { OfflineStatusIndicator };
