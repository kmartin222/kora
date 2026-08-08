import { TruckIcon } from "lucide-react";
import { NavLink } from "react-router-dom";
import type { NavItem } from "@/app/router/nav-config";
import { ROLE_LABELS } from "@/types/domain";
import type { Role } from "@/types/domain";
import { cn } from "@/lib/utils";

/**
 * Fixed left sidebar for `lg` and up — dispatch offices, supervisors, and
 * admins are far more likely to be at a desk than drivers/mechanics, but the
 * shell works for any role once a session exists.
 */
function DesktopSidebar({ items, role, companyName }: { items: NavItem[]; role: Role; companyName: string }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r-2 border-sidebar-border bg-sidebar text-sidebar-foreground print:hidden lg:flex">
      <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-5">
        <span className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
          <TruckIcon className="size-4.5" />
        </span>
        <div className="leading-tight">
          <p className="font-bold">FleetGuard</p>
          <p className="truncate text-xs text-sidebar-foreground/60">{companyName}</p>
        </div>
      </div>

      <nav aria-label="Primary" className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to.split("/").length <= 2}
            className={({ isActive }) =>
              cn(
                "flex min-h-tap items-center gap-3 rounded-md px-3 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                isActive && "bg-sidebar-accent text-sidebar-accent-foreground",
              )
            }
          >
            <item.icon className="size-5 shrink-0" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <p className="rounded-md bg-sidebar-accent px-3 py-2 text-xs font-medium text-sidebar-foreground/70">
          Signed in as {ROLE_LABELS[role]}
        </p>
      </div>
    </aside>
  );
}

export { DesktopSidebar };
