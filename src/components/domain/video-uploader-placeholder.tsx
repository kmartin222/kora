import { VideoIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/**
 * Reserved slot for future short video-clip capture (walkaround videos,
 * damage documentation). Not wired to storage in v1 — standardized photo
 * capture ships first, per the architecture plan's constraint that photo
 * capture must be solid before any richer media type is added.
 */
function VideoUploaderPlaceholder({ label, className }: { label: string; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <Badge variant="secondary">Coming soon</Badge>
      </div>
      <div className="flex flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-border py-8 text-muted-foreground">
        <VideoIcon className="size-6" />
        <p className="text-xs font-medium">Video capture isn't available yet</p>
      </div>
    </div>
  );
}

export { VideoUploaderPlaceholder };
