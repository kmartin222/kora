import { ArrowDownIcon, ArrowUpIcon, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardMetricCardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  trend?: { direction: "up" | "down"; label: string; tone?: "positive" | "negative" };
  tone?: "default" | "warning" | "destructive" | "success";
  className?: string;
}

const TONE_STYLES: Record<NonNullable<DashboardMetricCardProps["tone"]>, string> = {
  default: "bg-secondary text-secondary-foreground",
  warning: "bg-warning/15 text-warning-foreground",
  destructive: "bg-destructive/10 text-destructive",
  success: "bg-success/15 text-success",
};

/** Compact KPI tile for role dashboards — fleet size, open work orders, flagged inspections, etc. */
function DashboardMetricCard({ label, value, icon: Icon, trend, tone = "default", className }: DashboardMetricCardProps) {
  return (
    <div className={cn("flex flex-col gap-3 rounded-lg border border-border bg-card p-4 shadow-sm", className)}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {Icon && (
          <div className={cn("flex size-9 items-center justify-center rounded-md", TONE_STYLES[tone])}>
            <Icon className="size-4.5" />
          </div>
        )}
      </div>
      <p className="text-3xl font-bold tracking-tight text-foreground">{value}</p>
      {trend && (
        <p
          className={cn(
            "inline-flex items-center gap-1 text-xs font-medium",
            trend.tone === "negative" ? "text-destructive" : trend.tone === "positive" ? "text-success" : "text-muted-foreground",
          )}
        >
          {trend.direction === "up" ? <ArrowUpIcon className="size-3.5" /> : <ArrowDownIcon className="size-3.5" />}
          {trend.label}
        </p>
      )}
    </div>
  );
}

export { DashboardMetricCard };
