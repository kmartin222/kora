import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface InspectionProgressBarProps {
  completed: number;
  total: number;
  flaggedCount?: number;
  className?: string;
}

function InspectionProgressBar({ completed, total, flaggedCount = 0, className }: InspectionProgressBarProps) {
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-foreground">
          {completed} of {total} checks complete
        </span>
        {flaggedCount > 0 && (
          <span className="font-medium text-warning-foreground">
            {flaggedCount} flagged
          </span>
        )}
      </div>
      <Progress
        value={percent}
        aria-label="Inspection progress"
        indicatorClassName={flaggedCount > 0 ? "bg-warning" : undefined}
      />
    </div>
  );
}

export { InspectionProgressBar };
