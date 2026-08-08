import { MailIcon, PhoneIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/domain/status-badge";
import { ROLE_LABELS } from "@/types/domain";
import type { MembershipStatus, Role } from "@/types/domain";
import { cn } from "@/lib/utils";

interface EmployeeCardProps {
  fullName: string;
  role: Role;
  status: MembershipStatus;
  email: string;
  phone?: string | null;
  onClick?: () => void;
  className?: string;
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function EmployeeCard({ fullName, role, status, email, phone, onClick, className }: EmployeeCardProps) {
  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-lg border border-border bg-card p-4 shadow-sm",
        onClick &&
          "cursor-pointer transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      <Avatar className="size-11">
        <AvatarFallback>{initials(fullName)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-base font-semibold text-foreground">{fullName}</p>
          <Badge variant="outline">{ROLE_LABELS[role]}</Badge>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MailIcon className="size-3.5" />
            {email}
          </span>
          {phone && (
            <span className="inline-flex items-center gap-1">
              <PhoneIcon className="size-3.5" />
              {phone}
            </span>
          )}
        </div>
      </div>
      <StatusBadge status={status} />
    </div>
  );
}

export { EmployeeCard };
