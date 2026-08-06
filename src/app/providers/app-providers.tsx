import * as React from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ErrorBoundary } from "@/components/layout/error-boundary";
import { AuthProvider } from "./auth-provider";
import { OnlineStatusProvider } from "./online-status-provider";
import { QueryProvider } from "./query-provider";
import { ThemeProvider } from "./theme-provider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary boundaryName="root">
      <ThemeProvider>
        <QueryProvider>
          <OnlineStatusProvider>
            <AuthProvider>
              <TooltipProvider>
                {children}
                <Toaster position="top-center" />
              </TooltipProvider>
            </AuthProvider>
          </OnlineStatusProvider>
        </QueryProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
