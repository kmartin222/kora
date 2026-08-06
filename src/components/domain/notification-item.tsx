import {
  ClipboardCheckIcon,
  FlagIcon,
  type LucideIcon,
  MessageSquareIcon,
  ShieldAlertIcon,
  TriangleAlertIcon,
  UserPlusIcon,
  WrenchIcon,
} from "lucide-react";
import type { NotificationType } from "@/types/domain";
import { cn } from "@/lib/utils";

const TYPE_ICON: Record<NotificationType, LucideIcon> = {
  breakdown_reported: TriangleAlertIcon,
  mechanic_dispatched: WrenchIcon,
  work_order_updated: ClipboardCheckIcon,
  damage_review_needed: ShieldAlertIcon,
  inspection_flagged: FlagIcon,
  defect_reported: FlagIcon,
  service_call_updated: WrenchIcon,
  invitation_received: UserPlusIcon,
  approval_needed: UserPlusIcon,
  comment_added: MessageSquareIcon,
};

interface NotificationItemProps {
  type: NotificationType;
  title: string;
  description?: string;
  timestamp: string;
  isRead?: boolean;
  onClick?: () => void;
}

function NotificationItem({ type, title, description, timestamp, isRead = false, onClick }: NotificationItemProps) {
  const Icon = TYPE_ICON[type];

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
        !isRead && "bg-primary/5",
      )}
    >
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold text-foreground">{title}</span>
          {!isRead && <span className="size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
        </span>
        {description && <span className="mt-0.5 block truncate text-sm text-muted-foreground">{description}</span>}
        <span className="mt-0.5 block text-xs text-muted-foreground">{timestamp}</span>
      </span>
    </button>
  );
}

export { NotificationItem };
