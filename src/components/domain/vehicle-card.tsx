import { GaugeIcon, TruckIcon } from "lucide-react";
import { StatusBadge } from "@/components/domain/status-badge";
import type { VehicleStatus } from "@/types/domain";
import { cn } from "@/lib/utils";

interface VehicleCardProps {
  unitNumber: string;
  makeModel?: string;
  status: VehicleStatus;
  odometer?: number | null;
  openDefectCount?: number;
  onClick?: () => void;
  className?: string;
}

function VehicleCard({
  unitNumber,
  makeModel,
  status,
  odometer,
  openDefectCount,
  onClick,
  className,
}: VehicleCardProps) {
  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={cn(
        "flex w-full flex-col gap-3 rounded-lg border border-border bg-card p-4 text-left shadow-sm",
        onClick &&
          "cursor-pointer transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
            <TruckIcon className="size-5" />
          </div>
          <div>
            <p className="text-base font-semibold text-foreground">Unit {unitNumber}</p>
            {makeModel && <p className="text-sm text-muted-foreground">{makeModel}</p>}
          </div>
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <GaugeIcon className="size-4" />
          {odometer != null ? `${odometer.toLocaleString()} mi` : "No odometer reading"}
        </span>
        {!!openDefectCount && (
          <span className="font-medium text-warning-foreground">
            {openDefectCount} open defect{openDefectCount === 1 ? "" : "s"}
          </span>
        )}
      </div>
    </div>
  );
}

export { VehicleCard };
