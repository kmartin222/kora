import type { VariantProps } from "class-variance-authority";
import type { badgeVariants } from "@/components/ui/badge";
import type { Severity } from "@/types/domain";

export const SEVERITY_BADGE_VARIANT: Record<Severity, NonNullable<VariantProps<typeof badgeVariants>["variant"]>> = {
  low: "secondary",
  medium: "outline",
  high: "warning",
  critical: "destructive",
};
