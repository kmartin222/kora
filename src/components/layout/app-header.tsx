import { BellIcon, LogOutIcon, MoonIcon, SettingsIcon, SunIcon, TruckIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/app/providers/auth-provider";
import { useTheme } from "@/app/providers/theme-provider";
import { NotificationItem } from "@/components/domain/notification-item";
import { EmptyState } from "@/components/domain/empty-state";
import { OfflineStatusIndicator } from "@/components/layout/offline-status-indicator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_LABELS } from "@/types/domain";

// Demo notifications so the bell and its dropdown are reviewable before the
// notifications feature (architecture plan §14) is wired to real data.
const SAMPLE_NOTIFICATIONS = [
  {
    id: "1",
    type: "breakdown_reported" as const,
    title: "Breakdown reported — Unit 214",
    description: "Driver reported a hydraulic leak on Route 12.",
    timestamp: "8 min ago",
    isRead: false,
  },
  {
    id: "2",
    type: "work_order_updated" as const,
    title: "Work order WO-1042 completed",
    description: "Brake inspection closed out by J. Alvarez.",
    timestamp: "2 hours ago",
    isRead: true,
  },
];

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function AppHeader() {
  const { profile, signOut } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const unreadCount = SAMPLE_NOTIFICATIONS.filter((n) => !n.isRead).length;

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b-2 border-border bg-card px-4 lg:px-6">
      <Link to="/" className="flex items-center gap-2 font-bold text-foreground lg:hidden">
        <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <TruckIcon className="size-4.5" />
        </span>
        FleetGuard
      </Link>

      <div className="ml-auto flex items-center gap-1.5">
        <OfflineStatusIndicator className="mr-1 hidden sm:inline-flex" />

        <Button
          variant="ghost"
          size="icon"
          aria-label={resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        >
          {resolvedTheme === "dark" ? <SunIcon /> : <MoonIcon />}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
              <BellIcon />
              {unreadCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-1 -right-1 h-4.5 min-w-4.5 justify-center rounded-full p-0 text-[10px]"
                >
                  {unreadCount}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 p-1">
            <DropdownMenuLabel className="px-2.5 py-2 text-sm">Notifications</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {SAMPLE_NOTIFICATIONS.length === 0 ? (
              <EmptyState title="No notifications" className="border-none py-6" />
            ) : (
              <div className="flex flex-col gap-0.5">
                {SAMPLE_NOTIFICATIONS.map((n) => (
                  <NotificationItem key={n.id} {...n} />
                ))}
              </div>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 px-2" aria-label="Account menu">
              <Avatar className="size-8">
                <AvatarFallback>{profile ? initials(profile.full_name) : "?"}</AvatarFallback>
              </Avatar>
              <span className="hidden text-left text-sm leading-tight sm:block">
                <span className="block font-semibold text-foreground">{profile?.full_name ?? "Signed out"}</span>
                <span className="block text-xs text-muted-foreground">
                  {profile ? ROLE_LABELS[profile.role] : ""}
                </span>
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{profile?.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/settings/profile">
                <SettingsIcon />
                Profile & settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={() => void signOut()}>
              <LogOutIcon />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

export { AppHeader };
