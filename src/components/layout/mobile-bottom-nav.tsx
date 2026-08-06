import { NavLink } from "react-router-dom";
import type { NavItem } from "@/app/router/nav-config";
import { cn } from "@/lib/utils";

/**
 * Fixed bottom tab bar for phone-width screens. Capped at 5 items with
 * large (44px+) tap targets so it's usable with gloves / one thumb while a
 * driver is standing next to the vehicle. Hidden at the `lg` breakpoint,
 * where DesktopSidebar takes over.
 */
function MobileBottomNav({ items }: { items: NavItem[] }) {
  const visibleItems = items.filter((item) => item.showOnMobile).slice(0, 5);

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-border bg-card pb-[env(safe-area-inset-bottom)] print:hidden lg:hidden"
    >
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${visibleItems.length}, minmax(0, 1fr))` }}>
        {visibleItems.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.to.split("/").length <= 2}
              className={({ isActive }) =>
                cn(
                  "flex min-h-tap flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium text-muted-foreground transition-colors",
                  isActive && "text-primary",
                )
              }
            >
              <item.icon className="size-5.5" />
              <span className="truncate px-1">{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export { MobileBottomNav };
