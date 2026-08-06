import { type VariantProps, cva } from "class-variance-authority";
import { AlertTriangleIcon, InfoIcon, OctagonAlertIcon, XIcon } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

const bannerVariants = cva(
  "flex items-start gap-3 rounded-lg border-2 px-4 py-3 text-sm",
  {
    variants: {
      variant: {
        warning: "border-warning/40 bg-warning/15 text-warning-foreground [&_svg]:text-warning",
        critical:
          "border-destructive/40 bg-destructive/10 text-destructive [&_svg]:text-destructive",
        info: "border-info/40 bg-info/10 text-info [&_svg]:text-info",
      },
    },
    defaultVariants: { variant: "warning" },
  },
);

const ICONS = {
  warning: AlertTriangleIcon,
  critical: OctagonAlertIcon,
  info: InfoIcon,
};

interface WarningBannerProps extends VariantProps<typeof bannerVariants> {
  title: string;
  description?: string;
  className?: string;
  onDismiss?: () => void;
  actions?: React.ReactNode;
}

function WarningBanner({ variant = "warning", title, description, className, onDismiss, actions }: WarningBannerProps) {
  const Icon = ICONS[variant ?? "warning"];

  return (
    <div role="alert" className={cn(bannerVariants({ variant }), className)}>
      <Icon className="mt-0.5 size-5 shrink-0" />
      <div className="flex-1 space-y-1">
        <p className="font-semibold text-foreground">{title}</p>
        {description && <p className="text-muted-foreground">{description}</p>}
        {actions && <div className="pt-1.5">{actions}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-sm p-1 text-muted-foreground hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-ring"
          aria-label="Dismiss"
        >
          <XIcon className="size-4" />
        </button>
      )}
    </div>
  );
}

export { WarningBanner };
