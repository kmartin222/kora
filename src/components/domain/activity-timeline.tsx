import type { LucideIcon } from "lucide-react";
import { CircleIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ActivityTimelineEvent {
  id: string;
  title: string;
  description?: string;
  actorName?: string;
  timestamp: string;
  icon?: LucideIcon;
  tone?: "default" | "success" | "warning" | "destructive";
}

const TONE_STYLES: Record<NonNullable<ActivityTimelineEvent["tone"]>, string> = {
  default: "bg-muted text-muted-foreground",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning-foreground",
  destructive: "bg-destructive/10 text-destructive",
};

/**
 * Chronological event trail — inspection history, work order updates,
 * breakdown status changes, damage review decisions. Backed by immutable
 * audit_logs rows in production (architecture plan §15): this is a read-only
 * record, so it never renders an edit affordance.
 */
function ActivityTimeline({ events, className }: { events: ActivityTimelineEvent[]; className?: string }) {
  return (
    <ol className={cn("relative space-y-6 border-l-2 border-border pl-6", className)}>
      {events.map((event) => {
        const Icon = event.icon ?? CircleIcon;
        return (
          <li key={event.id} className="relative">
            <span
              className={cn(
                "absolute top-0.5 -left-[calc(1.5rem+9px)] flex size-6 items-center justify-center rounded-full ring-4 ring-background",
                TONE_STYLES[event.tone ?? "default"],
              )}
            >
              <Icon className="size-3.5" />
            </span>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <p className="text-sm font-semibold text-foreground">{event.title}</p>
              <time className="text-xs text-muted-foreground">{event.timestamp}</time>
            </div>
            {event.description && <p className="mt-0.5 text-sm text-muted-foreground">{event.description}</p>}
            {event.actorName && <p className="mt-0.5 text-xs text-muted-foreground">by {event.actorName}</p>}
          </li>
        );
      })}
    </ol>
  );
}

export { ActivityTimeline };
