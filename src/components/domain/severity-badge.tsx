import { OctagonAlertIcon, TriangleAlertIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Severity } from "@/types/domain";

const SEVERITY_CONFIG: Record<Severity, { label: string; variant: "secondary" | "warning" | "destructive"; icon?: typeof TriangleAlertIcon }> = {
  low: { label: "Low", variant: "secondary" },
  medium: { label: "Medium", variant: "warning" },
  high: { label: "High", variant: "warning", icon: TriangleAlertIcon },
  critical: { label: "Critical", variant: "destructive", icon: OctagonAlertIcon },
};

/** Severity is deliberately visually distinct from generic status — critical defects must never blend in. */
function SeverityBadge({ severity, className }: { severity: Severity; className?: string }) {
  const config = SEVERITY_CONFIG[severity];
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className={className}>
      {Icon && <Icon />}
      {config.label}
    </Badge>
  );
}

export { SeverityBadge };
