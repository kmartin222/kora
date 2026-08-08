import {
  ClipboardCheckIcon,
  ClipboardListIcon,
  FileBarChart2Icon,
  FileTextIcon,
  HistoryIcon,
  LayoutDashboardIcon,
  QrCodeIcon,
  ScrollTextIcon,
  SettingsIcon,
  ShieldAlertIcon,
  TriangleAlertIcon,
  TruckIcon,
  UserPlusIcon,
  UsersIcon,
  WrenchIcon,
} from "lucide-react";
import type { Role } from "@/types/domain";

export interface NavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboardIcon;
  /** Shown in the compact mobile bottom nav (max ~5 items). All items still appear in the desktop sidebar. */
  showOnMobile?: boolean;
}

export const ROLE_NAV: Record<Role, NavItem[]> = {
  driver: [
    { label: "Dashboard", to: "/driver", icon: LayoutDashboardIcon, showOnMobile: true },
    {
      label: "Pre-Trip",
      to: "/driver/inspections/pre-trip",
      icon: ClipboardCheckIcon,
      showOnMobile: true,
    },
    {
      label: "Post-Trip",
      to: "/driver/inspections/post-trip",
      icon: ClipboardListIcon,
      showOnMobile: true,
    },
    {
      label: "Report Issue",
      to: "/driver/breakdown/new",
      icon: TriangleAlertIcon,
      showOnMobile: true,
    },
    { label: "History", to: "/driver/history", icon: HistoryIcon, showOnMobile: true },
    // Not in the mobile bottom nav (already at the 5-item cap above) — reachable
    // from the desktop sidebar and from the "Scan Vehicle QR" quick action on
    // the dashboard instead.
    { label: "Scan Vehicle", to: "/scan-vehicle", icon: QrCodeIcon, showOnMobile: false },
  ],
  mechanic: [
    { label: "Dashboard", to: "/mechanic", icon: LayoutDashboardIcon, showOnMobile: true },
    {
      label: "New Inspection",
      to: "/mechanic/inspections/new",
      icon: ClipboardCheckIcon,
      showOnMobile: true,
    },
    {
      label: "Work Orders",
      to: "/mechanic/work-orders",
      icon: WrenchIcon,
      showOnMobile: true,
    },
    { label: "Vehicles", to: "/vehicles", icon: TruckIcon, showOnMobile: true },
  ],
  dispatcher: [
    { label: "Breakdown Queue", to: "/dispatch", icon: TriangleAlertIcon, showOnMobile: true },
    { label: "Assignments", to: "/dispatch/assignments", icon: UsersIcon, showOnMobile: true },
    { label: "Vehicles", to: "/vehicles", icon: TruckIcon, showOnMobile: true },
  ],
  supervisor: [
    { label: "Fleet Overview", to: "/supervisor", icon: LayoutDashboardIcon, showOnMobile: true },
    { label: "Vehicles", to: "/vehicles", icon: TruckIcon, showOnMobile: true },
    {
      label: "Damage Reviews",
      to: "/supervisor/damage-reviews",
      icon: ShieldAlertIcon,
      showOnMobile: true,
    },
    { label: "Reports", to: "/supervisor/reports", icon: FileBarChart2Icon, showOnMobile: false },
    { label: "Connect Vehicle", to: "/scan-vehicle", icon: QrCodeIcon, showOnMobile: false },
  ],
  company_admin: [
    { label: "Company", to: "/admin/company", icon: LayoutDashboardIcon, showOnMobile: true },
    { label: "Users", to: "/admin/users", icon: UserPlusIcon, showOnMobile: true },
    { label: "Vehicles", to: "/vehicles", icon: TruckIcon, showOnMobile: true },
    {
      label: "Templates",
      to: "/admin/inspection-templates",
      icon: FileTextIcon,
      showOnMobile: true,
    },
    { label: "Audit Log", to: "/admin/audit-log", icon: ScrollTextIcon, showOnMobile: false },
    { label: "Connect Vehicle", to: "/scan-vehicle", icon: QrCodeIcon, showOnMobile: false },
  ],
  super_admin: [
    { label: "Companies", to: "/platform", icon: LayoutDashboardIcon, showOnMobile: true },
  ],
};

export const ACCOUNT_NAV: NavItem[] = [
  { label: "Profile", to: "/settings/profile", icon: SettingsIcon },
  { label: "Notifications", to: "/settings/notifications", icon: TriangleAlertIcon },
];
