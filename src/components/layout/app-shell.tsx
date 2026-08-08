import { Outlet } from "react-router-dom";
import { useAuth } from "@/app/providers/auth-provider";
import { ROLE_NAV } from "@/app/router/nav-config";
import { AppHeader } from "@/components/layout/app-header";
import { DesktopSidebar } from "@/components/layout/desktop-sidebar";
import { ErrorBoundary } from "@/components/layout/error-boundary";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";

/**
 * Role-based layout shell: desktop sidebar + mobile bottom nav, both driven
 * by the same per-role nav config so they can never drift out of sync.
 * Mounted once per role section by the router (see app/router).
 */
function AppShell() {
  const { role } = useAuth();
  const navItems = role ? ROLE_NAV[role] : [];

  return (
    <div className="min-h-svh bg-background">
      {role && <DesktopSidebar items={navItems} role={role} companyName="Sample Street Sweeping Co." />}
      <div className="flex min-h-svh flex-col print:pl-0 lg:pl-64">
        <AppHeader />
        <main className="flex-1">
          <ErrorBoundary boundaryName="route">
            <Outlet />
          </ErrorBoundary>
        </main>
        {role && <MobileBottomNav items={navItems} />}
      </div>
    </div>
  );
}

export { AppShell };
