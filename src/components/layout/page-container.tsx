import * as React from "react";
import { cn } from "@/lib/utils";

interface PageContainerProps extends React.ComponentProps<"div"> {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
}

/**
 * Standard page wrapper: consistent max-width, spacing, and a strong page
 * heading. Every route-level page should render its content inside this.
 */
function PageContainer({ title, description, actions, className, children, ...props }: PageContainerProps) {
  return (
    <div className={cn("mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 pb-24 md:p-6 md:pb-6", className)} {...props}>
      {(title || actions) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            {title && (
              <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                {title}
              </h1>
            )}
            {description && <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

export { PageContainer };
